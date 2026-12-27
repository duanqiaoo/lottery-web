import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

const api = 'https://aicloud.amap.com/rest/api/qianyu/task/';
const day = 86_400_000;
const dateKey = ms => new Date(ms).toISOString().slice(0, 10).replaceAll('-', '');
const dimensions = ['age', 'sex', 'occupation'];
const read = path => JSON.parse(readFileSync(path, 'utf8'));

function save(path, data) {
  const temp = `${path}.${process.pid}.tmp`;
  writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
  renameSync(temp, path);
}

export function makeRequest(outlet, endTime, now = Date.now()) {
  // 以北京时间的自然日为准，用 UTC 做日期运算，避免本机时区影响。
  const today = Math.floor((now + 8 * 3600000) / day) * day;
  const end = Date.parse(`${endTime.slice(0, 4)}-${endTime.slice(4, 6)}-${endTime.slice(6)}T00:00:00Z`);
  if (!Number.isFinite(end) || dateKey(end) !== endTime || end > today - 2 * day || end - 6 * day < today - 365 * day) {
    throw Error(`请指定 yyyyMMdd 结束日，最晚 ${dateKey(today - 2 * day)}，整个 7 天区间需在最近一年内。`);
  }
  const request = {
    area: { location: outlet.location.join(','), radius: 500 },
    startTime: dateKey(end - 6 * day), endTime, profileKeys: dimensions, exact: true,
  };
  const requestId = 'lottery-' + createHash('sha256').update(JSON.stringify(request)).digest('hex');
  return { requestId, request };
}

async function call(path, key, body) {
  const response = await fetch(api + path, {
    method: body ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(30000),
    headers: { key, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw Error(`千舆请求失败：HTTP ${response.status}`);
  const payload = await response.json().catch(() => { throw Error('千舆未返回 JSON'); });
  if (payload?.code !== 0 || !payload.data) {
    throw Error(`千舆业务错误 ${payload?.code}：${payload?.message ?? '响应缺少 data'}`);
  }
  return payload.data;
}

export async function getResult(body, key, dir, request = call, pause = wait) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const receipt = join(dir, 'receipt.json');
  const file = join(dir, 'result.json');
  if (existsSync(file)) return read(file);
  if (!key) throw Error('请先在 .env.local 配置独立的 QIANYU_API_KEY。');
  const { taskId, taskType } = existsSync(receipt) ? read(receipt) : await request('submit/traffic-profile', key, body);
  if (!taskId || taskType !== 'PROFILE_SQL_TASK') throw Error('千舆任务回执无效，请核对任务类型。');
  save(receipt, { taskId, taskType });
  const query = new URLSearchParams({ taskId, taskType });
  for (let i = 0; i < 60; i++) {
    const state = await request(`status?${query}`, key);
    if (state.taskId !== taskId) throw Error('返回的任务编号不匹配。');
    if (state.status === 2) {
      const data = await request(`result?${query}`, key);
      if (data.taskId !== taskId || data.status !== 2 || data.result == null) throw Error('任务结果尚不可用，请用相同参数续查。');
      save(file, data.result);
      return data.result;
    }
    if (state.status === 3) throw Error(`画像任务失败：${state.errorMessage || state.errorCode || '请查看千舆控制台'}`);
    if (![0, 1].includes(state.status)) throw Error(`未识别的任务状态：${state.statusName || state.status}`);
    await pause(3000);
  }
  throw Error('任务仍在处理，已保存回执，请用相同参数续查。');
}

// 仅发布白名单内的聚合统计；不把任务回执、原始结果或下载地址放进前端。
export function toSnapshot(outlet, request, result) {
  const count = result?.count ?? result?.visitorCount ?? result?.totalCount;
  if (!Number.isSafeInteger(count) || count < 0) throw Error('无法识别到访人数，需核对 data.result 字段或文件引用。');
  const source = result.profile ?? result.profiles ?? result;
  const groups = {};
  for (const key of dimensions) {
    const group = source[key];
    if (!group || typeof group !== 'object') continue;
    const rows = Array.isArray(group) ? group : Object.entries(group).map(([label, count]) => ({ label, count }));
    const items = rows.map(row => ({ label: row?.label ?? row?.name, count: row?.count }));
    if (!items.length || !items.every(item => typeof item.label === 'string' && item.label.trim() &&
      item.label.length <= 40 && !/https?:/i.test(item.label) && Number.isSafeInteger(item.count) && item.count >= 0 && item.count <= count)) continue;
    groups[key] = items;
  }
  if (count && !Object.keys(groups).length) throw Error('未识别到人数分组，请核对画像字段；不将比例推算成人数。');
  return { id: outlet.id, location: request.area.location, radius: request.area.radius,
    start: request.startTime, end: request.endTime, count, groups };
}

async function main() {
  const [id, end, flag, ...rest] = process.argv.slice(2);
  if (!id || !end || (flag !== undefined && flag !== '--submit') || rest.length) {
    throw Error('用法：pnpm qianyu <网点ID> <结束日yyyyMMdd> [--submit]，默认仅预览。');
  }
  const outlet = ['fucai', 'ticai'].flatMap(name => read(`src/lottery/data/jiangsu_${name}_outlets.json`).outlets)
    .find(item => item.id === id);
  if (!outlet || !/^[\w-]+$/.test(id)) throw Error('网点 ID 无效。');
  const body = makeRequest(outlet, end);
  console.log(outlet.name, outlet.address, body.request);
  if (!flag) return console.log('预览，不联网。确认后追加 --submit，同一参数复用历史任务；每个新成功任务消耗 500 积分。');
  const dir = join(homedir(), '.cache', 'lottery-web', body.requestId);
  console.log(`私有任务缓存：${dir}`);
  const result = await getResult(body, process.env.QIANYU_API_KEY?.trim(), dir);
  const snapshot = toSnapshot(outlet, body.request, result);
  const folder = 'src/lottery/profiles';
  mkdirSync(folder, { recursive: true });
  save(`${folder}/${id}.json`, snapshot);
  console.log(`已生成 ${folder}/${id}.json，维度：${Object.keys(snapshot.groups).join('、') || '无到访'}。请核对后重新构建。`);
}

if (import.meta.main) main().catch(error => {
  const key = process.env.QIANYU_API_KEY;
  console.error(key ? error.message.replaceAll(key, '[已隐藏]') : error.message);
  process.exitCode = 1;
});

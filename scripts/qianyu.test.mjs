import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getResult, makeRequest, toSnapshot } from './qianyu.mjs';

const outlet = { id: '32010102', location: [118.822846, 32.045374] };
const now = Date.parse('2026-12-26T16:01:00Z');
const body = makeRequest(outlet, '20261225', now);
const receipt = { taskId: 'task/1', taskType: 'PROFILE_SQL_TASK' };
const result = { count: 100, profile: { age: { '30–39 岁': 45 }, sex: [{ name: '女性', count: 52 }] }, downloadUrl: 'private' };
function cache(t) {
  const dir = mkdtempSync(join(tmpdir(), 'qianyu-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('按北京时间限制 T-2、自然日和统计区间，重试复用 requestId', () => {
  assert.deepEqual(body.request, { area: { location: '118.822846,32.045374', radius: 500 }, startTime: '20261219',
    endTime: '20261225', profileKeys: ['age', 'sex', 'occupation'], exact: true });
  assert.equal(body.requestId, makeRequest(outlet, '20261225', now).requestId);
  assert.notEqual(body.requestId, makeRequest(outlet, '20261224', now).requestId);
  for (const date of ['20261226', '20260230', '20251228', 'bad']) assert.throws(() => makeRequest(outlet, date, now));
});

test('模拟提交、排队、运行、成功，断点续查、重复读取均不重新提交', async t => {
  const dir = cache(t);
  const calls = [];
  const states = [0, 1, 2];
  const mock = async (path, key, data) => {
    calls.push(path);
    assert.equal(key, 'test');
    if (path === 'submit/traffic-profile') {
      assert.deepEqual(data, body);
      return receipt;
    }
    assert.match(path, /^(status|result)\?taskId=task%2F1&taskType=PROFILE_SQL_TASK$/);
    return { ...receipt, status: states.shift() ?? 2, result };
  };
  await assert.rejects(getResult(body, 'test', dir, mock, () => { throw Error('interrupted'); }), /interrupted/);
  assert.deepEqual(await getResult(body, 'test', dir, mock, () => {}), result);
  assert.deepEqual(await getResult(body, '', dir, mock), result);
  assert.deepEqual(calls.map(path => path.split('?')[0]), ['submit/traffic-profile', 'status', 'status', 'status', 'result']);
});

test('无凭据、任务失败或回执不一致时停止', async t => {
  const dir = cache(t);
  await assert.rejects(getResult(body, '', dir, assert.fail), /QIANYU_API_KEY/);
  await assert.rejects(getResult(body, 'test', dir, async () => ({ ...receipt, status: 3 })), /失败/);
  await assert.rejects(getResult(body, 'test', dir, async () => ({ taskId: 'other', status: 2 })), /不匹配/);
});

test('只输出已识别的聚合数据，不传播下载链接或把比例误作人数', () => {
  const snapshot = toSnapshot(outlet, body.request, result);
  assert.deepEqual(snapshot.groups, { age: [{ label: '30–39 岁', count: 45 }], sex: [{ label: '女性', count: 52 }] });
  assert.ok(!JSON.stringify(snapshot).includes('private'));
  assert.equal(toSnapshot(outlet, body.request, { count: 0 }).count, 0);
  assert.throws(() => toSnapshot(outlet, body.request, { downloadUrl: 'private' }), /到访人数/);
  assert.throws(() => toSnapshot(outlet, body.request, { count: 100, age: { A: 0.45 } }), /分组/);
});

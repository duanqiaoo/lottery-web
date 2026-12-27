# 彩票网点智能选址

独立 React + TypeScript + Vite 应用，访问 `/` 直接进入地图，不需要登录或原站后端。

## 本地运行

1. 使用 Node.js 24 和 pnpm 12，执行 `pnpm install --frozen-lockfile`。
2. 如果 `.env.local` 不存在，执行 `cp .env.example .env.local`。
3. 在[高德开放平台](https://lbs.amap.com/api/javascript-api-v2/prerequisites)创建应用，添加 **Web 端（JS API）** Key。
4. 在 `.env.local` 填写 `VITE_AMAP_KEY`。仅配置 Key 时直连高德；需要配套安全密钥的 Key 还要填写 `AMAP_SECURITY_JS_CODE`。不要把安全密钥加上 `VITE_` 前缀或提交到 Git。
5. 运行 `pnpm dev`，默认访问 http://localhost:5730/ 。修改配置后重启服务。

## 验证与部署

- `pnpm typecheck`、`pnpm lint`、`pnpm build`；`pnpm preview` 本地预览构建结果。
- 配置安全密钥后，本地开发及预览由 Vite 代理 `/_AMapService/`，在服务端添加安全密钥。生产构建如需代理，可设置 `AMAP_USE_PROXY=true` 而不向构建机提供安全密钥。启用代理的构建发布时须按[高德安全密钥使用说明](https://lbs.amap.com/api/javascript-api-v2/guide/abc/jscode)配置同源反向代理，并设置正式域名白名单。
- 江苏福彩、体彩网点来自 `src/lottery/data/` 的本地快照，随前端公开分发。经营指标和分析面板含模拟数据；推荐选址开关仅切换界面状态，未接入推荐计算。

## 高德千舆 · 单地点客群画像（无后端）

赛前按网点生成静态快照，部署时只需 `dist/`。地图仍需要联网；访问页面、点击网点和构建都不会提交千舆任务。点击任意福彩或体彩网点，右侧「经营表现」之后显示「周边到访客群画像」，地图同步标出统计范围。默认所有网点共用一份半径 500 米的模拟画像；仅当快照的网点 ID 和坐标均匹配时使用该快照。周边到访不代表进店、购彩或销量。

1. 在[高德千舆开放平台](https://lbsai.amap.com/open-api)申请独立的 API Key，本机 `.env.local` 配置 `QIANYU_API_KEY`（不要加 `VITE_`，不要使用地图 JS Key）。
2. `pnpm qianyu 32010102 20261220` 只预览请求，不联网。参数是网点 ID、北京时间结束日（示例需按日期调整）。使用截至 T−2、最近一年内的连续 7 个自然日和 500 米半径，精确去重，请求年龄、性别、职业。
3. **每个成功任务 500 积分**。核对后再运行 `pnpm qianyu 32010102 20261220 --submit`。同一参数复用 requestId，提交回执和原始结果只存放在 `~/.cache/lottery-web/`。超时或中断后使用相同命令续查，不要更换日期重试。
4. 检查 `src/lottery/profiles/<网点ID>.json` 后运行 `pnpm build`。每个网点只保留最后一次成功生成的快照。此目录被 Git 忽略，但其中的 JSON 会随本机构建公开分发；仅放入允许展示的聚合统计。只在 GitHub 拉取源码构建不会带上本地快照。

`data.result` 的完整画像结构需以真实回包为准。当前适配到访人数 `count / visitorCount / totalCount`，以及 `profile / profiles / 根对象` 下的 `age / sex / occupation` 人数映射或 `{label 或 name, count}` 数组。只显示识别出的维度；结果只有下载引用、比例或无法识别时不生成错误画像，按终端提示检查本机 `result.json`，适配 `scripts/qianyu.mjs` 的 `toSnapshot` 后重跑同一命令即可复用缓存。`pnpm test` 使用模拟回包，不消耗积分。

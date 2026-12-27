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

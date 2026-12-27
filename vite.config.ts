import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'AMAP_');
  const code = env.AMAP_SECURITY_JS_CODE?.trim();
  const amapProxy = (target: string) => ({
    target,
    changeOrigin: true,
    rewrite(path: string) {
      const url = new URL(path, target);
      if (code) url.searchParams.set('jscode', code);
      return url.pathname.replace(/^\/_AMapService/, '') + url.search;
    },
  });

  return {
    plugins: [react(), tailwindcss()],
    define: { __USE_AMAP_PROXY__: Boolean(code) || env.AMAP_USE_PROXY === 'true' },
    server: {
      port: 5730,
      proxy: {
        '/_AMapService/v4/map/styles': amapProxy('https://webapi.amap.com'),
        '/_AMapService/': amapProxy('https://restapi.amap.com'),
      },
    },
  };
});

/// <reference types="vite/client" />

declare const __USE_AMAP_PROXY__: boolean;

interface ImportMetaEnv {
  readonly VITE_AMAP_KEY?: string;
}

interface Window {
  _AMapSecurityConfig?: { serviceHost: string };
  Loca?: unknown;
}

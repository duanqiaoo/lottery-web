import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, ConfigProvider } from 'antd';
import './index.css';
import Lottery from './lottery';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider theme={{ hashed: false, token: { colorPrimary: '#3399cc' } }}>
      <App className="h-full">
        <Lottery />
      </App>
    </ConfigProvider>
  </StrictMode>,
);

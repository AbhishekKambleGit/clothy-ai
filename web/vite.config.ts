import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = (env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const proxyHeaders = {
    'Bypass-Tunnel-Reminder': 'true',
    'ngrok-skip-browser-warning': 'true',
  };

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 5173,
      strictPort: false,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          headers: proxyHeaders,
        },
        '/health': {
          target: proxyTarget,
          changeOrigin: true,
          headers: proxyHeaders,
        },
        '/vton_assets': {
          target: proxyTarget,
          changeOrigin: true,
          headers: proxyHeaders,
        },
      },
    },
  };
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => {
  // Render sets RENDER=true. Fail the build instead of publishing a site that cannot reach the API.
  const apiBase = process.env.VITE_API_BASE_URL || '';
  if (command === 'build' && process.env.RENDER && !/^https:\/\/(?!localhost)/.test(apiBase)) {
    throw new Error('Set VITE_API_BASE_URL to the https URL of takumi-backend before building on Render.');
  }

  return {
    plugins: [react()],
    server: {
      port: 5173,
      open: false,
      proxy: {
        '/api': {
          target: 'http://localhost:8080',
          changeOrigin: true,
        },
      },
    },
  };
});

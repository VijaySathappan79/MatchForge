import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const nvidiaProxy = {
  '/nvidia-proxy': {
    target: 'https://integrate.api.nvidia.com',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/nvidia-proxy/, ''),
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
    proxy: nvidiaProxy,
  },
  preview: {
    port: 4173,
    proxy: nvidiaProxy,
  },
  optimizeDeps: {
    include: ['pdfjs-dist'],
  },
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 1200,
  },
});

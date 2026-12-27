import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiProxies = {
  '/groq-proxy': {
    target: 'https://api.groq.com',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/groq-proxy/, ''),
  },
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
    proxy: apiProxies,
  },
  preview: {
    port: 4173,
    proxy: apiProxies,
  },
  optimizeDeps: {
    include: ['pdfjs-dist'],
  },
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 1200,
  },
});

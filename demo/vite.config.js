import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: 'assets/index.jsx',
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000'
    }
  },
  css: {
    preprocessorOptions: {
      css: {
        // Enable CSS Modules if needed
        modules: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
});
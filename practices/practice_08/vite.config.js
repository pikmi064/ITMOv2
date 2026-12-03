import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const proxy = {
  '/api': process.env.TRACKER_API_URL || 'http://127.0.0.1:8040',
};

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
});

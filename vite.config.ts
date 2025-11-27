import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    https: false, // Set to true for local HTTPS testing
    host: true,
    port: 5173
  }
});
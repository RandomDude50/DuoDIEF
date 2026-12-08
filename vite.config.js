import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const SERVER = 'http://localhost:3000';

export default defineConfig({
  root: 'client',
  plugins: [react()],
  // In sviluppo (npm run dev) le chiamate al backend vengono inoltrate al server Node
  server: {
    proxy: {
      '/api': SERVER,
      '/health': SERVER,
      '/socket.io': { target: SERVER, ws: true }
    },
    fs: { allow: ['..'] }
  }
});

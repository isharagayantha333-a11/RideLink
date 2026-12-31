import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api/accounts': { target: 'http://localhost:8081' },
      '/api/auth': { target: 'http://localhost:8081' },
      '/api/admin': { target: 'http://localhost:8081' },
      '/api/drivers': { target: 'http://localhost:8082' },
      '/api/vehicles': { target: 'http://localhost:8082' },
      '/api/platform': { target: 'http://localhost:8082' },
      '/api/rides': { target: 'http://localhost:8083' },
      '/api/ratings': { target: 'http://localhost:8083' },
      '/api/fare': { target: 'http://localhost:8084' }
    }
  }
});

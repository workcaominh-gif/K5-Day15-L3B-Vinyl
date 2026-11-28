import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev: `python ui/server.py` (cổng 8790) chạy bộ điều phối thật; Vite chuyển /api sang đó.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://127.0.0.1:8790' } },
});

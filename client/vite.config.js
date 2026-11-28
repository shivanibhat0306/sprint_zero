import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The UI runs on 5173. The FastAPI backend runs on 8000 (see src/api/client.js).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});

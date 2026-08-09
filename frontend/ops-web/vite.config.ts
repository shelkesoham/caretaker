import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Pin to 5175: backend CORS allowlist in backend/src/main.ts only permits
// 5173, 5174, and 5175. strictPort makes a port collision fail loudly.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5175,
    strictPort: true,
  },
})

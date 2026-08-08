import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Pin to 5174: backend CORS allowlist in backend/src/main.ts only permits
// 5173 and 5174. strictPort makes a port collision fail loudly instead of
// silently drifting to 5175 (which would break every request).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
  },
})

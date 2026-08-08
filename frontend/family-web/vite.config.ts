import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Port is pinned deliberately: the backend's CORS allowlist in
// backend/src/main.ts only permits 5173 and 5174. If Vite silently drifts to
// 5175 because the port is busy, every request fails CORS and it looks like
// an auth bug. strictPort makes it fail loudly instead.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
})

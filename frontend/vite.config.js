import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// VITE_BASE lets the same app be served from a sub-path (e.g. the portfolio demo at /demos/fitcoach/).
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5173 },
  build: { chunkSizeWarningLimit: 1200 },
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Local API by default. MHW_API_TARGET=https://mattwoodworks.onrender.com npm run dev uses the LIVE server (real data).
const api = process.env.MHW_API_TARGET || 'http://127.0.0.1:8080'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: api,
        changeOrigin: true,
      },
      '/health': {
        target: api,
        changeOrigin: true,
      },
    },
  },
  // Top-level — do not nest under `server` or Vite ignores it.
  preview: {
    proxy: {
      '/api': { target: api, changeOrigin: true },
      '/health': { target: api, changeOrigin: true },
    },
  },
})

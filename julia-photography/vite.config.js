import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Das Manifest braucht scripts/prerender.js, um je Seite das passende
  // JS-Paket per modulepreload anzukuendigen.
  build: { manifest: true },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})

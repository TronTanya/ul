import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const sharedDir = fileURLToPath(new URL('../shared', import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    // Общие правила и каталог — в ../shared (их же использует backend).
    alias: { '@shared': sharedDir },
  },
  server: {
    fs: { allow: ['.', sharedDir] },
    // npm run server на 8787 + VITE_API_URL=/ → запросы /api идут на сервер
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
})

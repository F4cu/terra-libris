import { defineConfig } from 'vite'

// GitHub Pages serves the repo at /terra-libris/. Change to '/' for a custom domain.
export default defineConfig({
  base: '/terra-libris/',
  worker: { format: 'es' },
})

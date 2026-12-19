import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Default build: the SPA is served by Laravel, assets live under /spa/ and the app itself
// runs at the site root (Laravel's fallback route returns public/spa/index.html).
// On Vercel (VERCEL=1) the SPA is a static site in dist/ and Vercel forwards /api to Laravel.
const onVercel = !!process.env.VERCEL

export default defineConfig(({ command }) => ({
  base: command === 'build' && !onVercel ? '/spa/' : '/',
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
      '/sanctum': 'http://localhost:8000',
    },
  },
  build: {
    outDir: onVercel ? 'dist' : '../backend/public/spa',
    emptyOutDir: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
    css: false,
  },
}))

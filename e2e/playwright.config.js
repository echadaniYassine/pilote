import { defineConfig, devices } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const backend = path.resolve(here, '../backend')
const PORT = Number(process.env.E2E_PORT ?? 8001)
const BASE_URL = `http://127.0.0.1:${PORT}`

// Locally the Playwright CDN may be blocked: E2E_CHROME=/usr/bin/google-chrome
// (or any Chrome/Chromium binary) runs the tests with that browser instead.
const executablePath = process.env.E2E_CHROME || undefined

export default defineConfig({
  testDir: './tests',
  // The tests share one seeded database and change it, so they run one after another.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: BASE_URL,
    locale: 'en-GB',
    timezoneId: 'Africa/Casablanca',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, launchOptions: { executablePath } },
    },
  ],
  webServer: {
    // A fresh SQLite database with the demo seed, then the Laravel server.
    // The React app must be built first (cd frontend && npm run build).
    command: `php -r "touch('database/e2e.sqlite');" && php artisan migrate:fresh --seed --force && php artisan serve --host=127.0.0.1 --port=${PORT}`,
    cwd: backend,
    url: `${BASE_URL}/up`,
    timeout: 120_000,
    reuseExistingServer: false,
    stdout: 'ignore',
    stderr: 'pipe',
    env: {
      APP_ENV: 'local',
      APP_URL: BASE_URL,
      DB_CONNECTION: 'sqlite',
      DB_DATABASE: path.join(backend, 'database', 'e2e.sqlite'),
      SESSION_DRIVER: 'database',
      SESSION_SECURE_COOKIE: 'false',
      SANCTUM_STATEFUL_DOMAINS: `localhost:${PORT},127.0.0.1:${PORT}`,
      QUEUE_CONNECTION: 'sync',
      MAIL_MAILER: 'log',
      // Fresh cache per request: no login throttling between test runs.
      CACHE_STORE: 'array',
    },
  },
})

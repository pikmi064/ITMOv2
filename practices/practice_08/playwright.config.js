import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:14173';
const apiURL = 'http://127.0.0.1:18040';

export default defineConfig({
  testDir: './tests',
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL,
    locale: 'ru-RU',
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    trace: 'retain-on-failure',
  },
  webServer: [
    { command: 'python3 backend.py --port 18040', url: `${apiURL}/api/tasks`, gracefulShutdown: { signal: 'SIGINT', timeout: 3000 } },
    { command: 'npm run dev -- --port 14173', url: baseURL, env: { TRACKER_API_URL: apiURL } },
  ],
});

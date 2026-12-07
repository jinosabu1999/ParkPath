// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/** ParkPath E2E — real Chromium against a local static server. */
module.exports = defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:8090',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'python3 -m http.server 8090 --bind 127.0.0.1',
    url: 'http://localhost:8090',
    reuseExistingServer: !process.env.CI,
    timeout: 15_000,
  },
});

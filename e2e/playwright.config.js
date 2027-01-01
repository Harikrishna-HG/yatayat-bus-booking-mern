const { defineConfig, devices } = require('@playwright/test');

// The whole system on its own ports: a throw-away database, a stand-in payment gateway and both
// sites. Nothing here reads a .env file or touches real data.
const API_URL = 'http://localhost:5100';
const env = { VITE_API_BASE_URL: API_URL };
// The built sites, as visitors get them. Built next to the packages, so dist/ stays untouched.
const site = (port) => `npx vite build --outDir node_modules/.e2e --emptyOutDir && npx vite preview --outDir node_modules/.e2e --port ${port} --strictPort`;
const reuseExistingServer = !process.env.CI;
// On a developer's computer the installed Edge or Chrome can be used instead of a download:
//   E2E_BROWSER=msedge npm test
const channel = process.env.E2E_BROWSER;

module.exports = defineConfig({
  testDir: './tests',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  workers: 3,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list']],
  use: { baseURL: 'http://localhost:5273', channel, trace: 'retain-on-failure', timezoneId: 'America/New_York' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel }, testMatch: /customer|layout/ },
  ],
  webServer: [
    { command: 'node test/dev-stack.js', cwd: '../server', url: `${API_URL}/api/health`, reuseExistingServer, timeout: 90_000 },
    { command: site(5273), cwd: '../client', url: 'http://localhost:5273', env, reuseExistingServer, timeout: 90_000 },
    { command: site(5274), cwd: '../server/Admin', url: 'http://localhost:5274', env, reuseExistingServer, timeout: 90_000 },
  ],
});

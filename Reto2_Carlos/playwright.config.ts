import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 15_000,
  use: {
    baseURL: 'http://localhost:8000',
    headless: true,
  },
  webServer: {
    command: 'python3 -m http.server 8000 --directory ../App',
    port: 8000,
    reuseExistingServer: !process.env.CI,
  },
});

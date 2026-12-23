import { defineConfig } from '@playwright/test';

const port = 8123;
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  // The installed Chrome is used, so there is no browser download.
  use: { channel: 'chrome', baseURL: `http://127.0.0.1:${port}/autistic-communication-app/`, screenshot: 'only-on-failure',
    contextOptions: { reducedMotion: 'reduce' } },
  webServer: { command: `python3 -m http.server ${port} --bind 127.0.0.1 --directory dist`, url: `http://127.0.0.1:${port}/autistic-communication-app/`, reuseExistingServer: false },
});

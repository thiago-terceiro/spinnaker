import { createRequire } from 'node:module';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const require = createRequire(import.meta.url);
const vitePkgPath = require.resolve('vite/package.json');
const viteBin = path.join(path.dirname(vitePkgPath), 'bin', 'vite.js');

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  timeout: 60000,
  retries: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5179',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: `"${process.execPath}" "${viteBin}" --host 127.0.0.1 --port 5179 --strictPort`,
    url: 'http://127.0.0.1:5179',
    reuseExistingServer: !process.env.CI,
    timeout: 45000,
  },
});

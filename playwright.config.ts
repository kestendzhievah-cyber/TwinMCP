import { defineConfig, devices } from '@playwright/test';
import { resolve } from 'path';

/**
 * Playwright configuration for TwinMCP E2E tests
 */
export default defineConfig({
  testDir: resolve(__dirname, 'e2e'),
  // Only match spec files in the e2e directory, not in packages/ or apps/backend/src/__tests__/
  testMatch: ['e2e/**/*.spec.ts'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
    ['github'],
  ],
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'pnpm --filter @twinmcp/backend dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
    env: {
      DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/twinmcp',
      DATABASE_URL_UNPOOLED: 'postgresql://postgres:postgres@localhost:5432/twinmcp',
      NODE_ENV: 'test',
    },
  },
});
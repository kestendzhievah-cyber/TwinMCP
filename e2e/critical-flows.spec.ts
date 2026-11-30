import { test, expect } from '@playwright/test';
import {
  signupUser,
  loginUser,
  createServer,
  installMCP,
  waitForServerRunning,
  TIMEOUTS,
} from './fixtures/test-data';

test.describe('Critical User Flows', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test.describe('User Authentication', () => {
    test('should sign up a new user', async ({ page }) => {
      await signupUser(page);
      await expect(page).toHaveURL('/onboarding');
      await expect(page.locator('text=Welcome')).toBeVisible();
    });

    test('should log in existing user', async ({ page }) => {
      await loginUser(page);
      await expect(page).toHaveURL('/dashboard');
      await expect(page.locator('text=Dashboard')).toBeVisible();
    });
  });

  test.describe('Server Management', () => {
    test('should create a new server', async ({ page }) => {
      await loginUser(page);
      await createServer(page);
      await expect(page.locator('text=Server created')).toBeVisible({ timeout: 30000 });
    });

    test('should show server in dashboard', async ({ page }) => {
      await loginUser(page);
      await page.goto('/dashboard/servers');
      await expect(page.locator('text=E2E Test Server')).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('MCP Installation', () => {
    test('should install filesystem MCP', async ({ page }) => {
      await loginUser(page);
      await installMCP(page, 'filesystem', {
        FILESYSTEM_PATH: '/workspace/home',
      });
      await expect(page.locator('text=Installed')).toBeVisible({ timeout: 60000 });
    });

    test('should install multiple MCPs', async ({ page }) => {
      await loginUser(page);

      for (const slug of ['memory', 'sequential-thinking']) {
        await installMCP(page, slug);
        await expect(page.locator('text=Installed')).toBeVisible({ timeout: 60000 });
      }

      await page.goto('/dashboard/servers');
      await expect(page.locator('text=memory')).toBeVisible();
      await expect(page.locator('text=sequential-thinking')).toBeVisible();
    });
  });

  test.describe('Server Status', () => {
    test('server should show running status', async ({ page }) => {
      await loginUser(page);
      await waitForServerRunning(page, 'e2e-test-server');
      await expect(page.locator('text=Running')).toBeVisible({ timeout: 60000 });
    });
  });
});

test.describe('Authentication & Authorization', () => {
  test('should redirect unauthenticated users to sign-in', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL('/sign-in');
  });

  test('should reject invalid credentials', async ({ page }) => {
    await page.goto('/sign-in');
    await page.fill('input[name="email"]', 'wrong@email.com');
    await page.fill('input[name="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Invalid credentials')).toBeVisible();
  });
});

test.describe('Dashboard Navigation', () => {
  test('should navigate to all main sections', async ({ page }) => {
    await loginUser(page);

    await page.click('text=Servers');
    await expect(page).toHaveURL('/dashboard/servers');

    await page.click('text=Billing');
    await expect(page).toHaveURL('/dashboard/billing');

    await page.click('text=Settings');
    await expect(page).toHaveURL('/dashboard/settings');
  });
});

test.describe('MCP Proxy', () => {
  test('should return 402 when wallet is empty', async ({ page }) => {
    // This test requires a user with empty wallet
    // Implementation would need a test user with zero balance
    test.skip('Requires test user with empty wallet');
  });

  test('should enforce rate limits', async ({ page }) => {
    // Test rate limiting on MCP proxy
    test.skip('Requires rate limit configuration');
  });
});
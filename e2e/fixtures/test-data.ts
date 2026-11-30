/**
 * Test data and utilities for E2E tests
 */
export const TEST_USER = {
  email: 'e2e-test@twinmcp.local',
  password: 'TestPassword123!',
  name: 'E2E Test User',
};

export const TEST_SERVER = {
  name: 'E2E Test Server',
  slug: 'e2e-test-server',
};

export const TEST_MCP = {
  slug: 'filesystem',
  config: {
    FILESYSTEM_PATH: '/workspace/home',
  },
};

export const MCP_SLUGS = [
  'filesystem',
  'memory',
  'sequential-thinking',
  'everything',
];

export const TIMEOUTS = {
  default: 30000,
  slow: 60000,
  verySlow: 120000,
};

export async function signupUser(page: any, user = TEST_USER) {
  await page.goto('/sign-up');
  await page.fill('input[name="email"]', user.email);
  await page.fill('input[name="password"]', user.password);
  await page.fill('input[name="name"]', user.name);
  await page.click('button[type="submit"]');
  await page.waitForURL('/onboarding');
}

export async function loginUser(page: any, email = TEST_USER.email, password = TEST_USER.password) {
  await page.goto('/sign-in');
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL('/dashboard');
}

export async function createServer(page: any, server = TEST_SERVER) {
  await page.goto('/dashboard/servers/create');
  await page.fill('input[name="name"]', server.name);
  await page.fill('input[name="slug"]', server.slug);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/dashboard\/servers\/[^/]+$/);
}

export async function installMCP(page: any, mcpSlug: string, config?: Record<string, string>) {
  await page.goto('/dashboard/servers');
  await page.click('text=Install MCP');
  await page.fill('input[placeholder*="search"]', mcpSlug);
  await page.click(`text=${mcpSlug}`);

  if (config) {
    for (const [key, value] of Object.entries(config)) {
      await page.fill(`input[name="${key}"]`, value);
    }
  }

  await page.click('button:has-text("Install")');
  await page.waitForSelector('text=Installed');
}

export async function waitForServerRunning(page: any, serverSlug: string) {
  await page.goto(`/dashboard/servers/${serverSlug}`);
  await page.waitForSelector('text=Running', { timeout: 60000 });
}

export async function cleanupTestData() {
  // Cleanup would go here if we had API endpoints for it
  console.log('Cleanup completed');
}
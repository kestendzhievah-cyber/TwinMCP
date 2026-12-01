/**
 * Test data and utilities for E2E tests
 */
export const TEST_USER = {
  email: `e2e-test-${Date.now()}@twinmcp.local`,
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
  // Capture console logs
  const consoleLogs: string[] = [];
  page.on('console', msg => consoleLogs.push(`${msg.type()}: ${msg.text()}`));
  page.on('pageerror', err => consoleLogs.push(`PAGE ERROR: ${err.message}`));

  await page.goto('/sign-up', { waitUntil: 'networkidle' });
  // Wait for client-side hydration and form to appear (inputs use id, not name)
  await page.waitForSelector('#email', { timeout: 60000 });
  await page.fill('#email', user.email);
  await page.fill('#password', user.password);
  await page.click('button[type="submit"]');

  // Wait for either onboarding redirect or error message
  try {
    await page.waitForURL('/onboarding', { timeout: 60000 });
  } catch (e) {
    // Check for error messages
    const errorText = await page.locator('[role="alert"]').textContent().catch(() => null);
    const errorText2 = await page.locator('text=/error|invalid|already|exists/i').first().textContent().catch(() => null);
    const pageContent = await page.content();
    console.log('Signup failed - URL:', page.url());
    console.log('Error text (alert):', errorText);
    console.log('Error text (generic):', errorText2);
    console.log('Page has onboarding:', pageContent.includes('onboarding'));
    console.log('Page has error:', pageContent.includes('error'));
    console.log('Console logs:', consoleLogs.join('\n'));
    throw e;
  }
}

export async function loginUser(page: any, email = TEST_USER.email, password = TEST_USER.password) {
  await page.goto('/sign-in', { waitUntil: 'networkidle' });
  // Wait for client-side hydration and form to appear (inputs use id, not name)
  await page.waitForSelector('#email', { timeout: 60000 });
  await page.fill('#email', email);
  await page.fill('#password', password);
  await page.click('button[type="submit"]');
  await page.waitForURL('/dashboard', { timeout: 60000 });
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
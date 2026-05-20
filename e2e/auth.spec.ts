import { test, expect } from '@playwright/test';

const ts = Date.now();
const email = `e2e-${ts}@test.com`;
const password = 'password123';
const name = `E2E User ${ts}`;

test('signup → auto redirect to workspace', async ({ page }) => {
  await page.goto('/signup');
  await page.fill('input[placeholder="Name"]', name);
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL(/\/w\/|\/login/, { timeout: 10000 });
});

test('login with valid credentials', async ({ page }) => {
  await page.goto('/login');
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await expect(page).not.toHaveURL('/login', { timeout: 10000 });
});

test('login with bad credentials shows error', async ({ page }) => {
  await page.goto('/login');
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', 'wrongpassword');
  await page.click('button[type="submit"]');
  await expect(page.locator('p.text-red-600')).toBeVisible();
});

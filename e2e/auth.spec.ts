import { test, expect } from "@playwright/test";

test("signup, login, and access protected page", async ({ page }) => {
  const uniqueEmail = `test-${Date.now()}@example.com`;

  await page.goto("/signup");
  await page.fill('input[placeholder="Name"]', "Test User");
  await page.fill('input[placeholder="Email"]', uniqueEmail);
  await page.fill('input[type="password"]', "password123");
  await page.click('button[type="submit"]');

  await expect(page).toHaveURL("/");

  await expect(page.locator("text=Select workspace")).toBeVisible();

  const logoutButton = page.locator("text=Log out");
  if (await logoutButton.isVisible()) {
    await logoutButton.click();
    await expect(page).toHaveURL("/login");
  }

  await page.fill('input[placeholder="Email"]', uniqueEmail);
  await page.fill('input[placeholder="Password"]', "password123");
  await page.click('button[type="submit"]');

  await expect(page).toHaveURL("/");
});

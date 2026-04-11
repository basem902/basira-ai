import { test, expect } from "./fixtures";

test.describe("public pages", () => {
  test("landing page loads with Arabic RTL and correct title", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    await expect(html).toHaveAttribute("lang", "ar");
    await expect(html).toHaveAttribute("dir", "rtl");
    await expect(page).toHaveTitle(/بصيرة/);
  });

  test("/login shows email + password inputs and submit button", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator('input[type="email"][name="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"][name="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test("/signup shows full name, email, and password fields", async ({ page }) => {
    await page.goto("/signup");
    await expect(page.locator('input[name="full_name"]')).toBeVisible();
    await expect(page.locator('input[type="email"][name="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"][name="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test("/forgot-password shows email input and submit", async ({ page }) => {
    await page.goto("/forgot-password");
    await expect(page.locator('input[type="email"][name="email"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test("/manifest.webmanifest returns JSON with Arabic name", async ({ request }) => {
    const response = await request.get("/manifest.webmanifest");
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(typeof body.name).toBe("string");
    expect(body.name).toContain("بصيرة");
  });
});

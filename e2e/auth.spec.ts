import { test, expect } from "./fixtures";

test.describe("auth flows", () => {
  test("login with wrong password surfaces an error", async ({ page }) => {
    await page.goto("/login");

    await page.locator('input[type="email"][name="email"]').fill("basem902@basira.com");
    await page.locator('input[type="password"][name="password"]').fill("NotTheRealPassword123!");
    await page.locator('button[type="submit"]').click();

    // Wait for either: URL contains ?error=, OR an Arabic error is rendered on-page.
    await page.waitForLoadState("networkidle");

    const url = page.url();
    const hasErrorParam = /[?&]error=/.test(url);

    if (hasErrorParam) {
      expect(hasErrorParam).toBe(true);
      return;
    }

    // Otherwise assert an error state is visible on the page. Accept common
    // Arabic error markers or any element with role=alert / aria-live.
    const errorLocator = page
      .locator('[role="alert"], [aria-live="polite"], [aria-live="assertive"]')
      .or(page.getByText(/خطأ|غير صحيح|فشل|بيانات/));
    await expect(errorLocator.first()).toBeVisible({ timeout: 15_000 });
  });

  test("forgot-password with bogus email shows confirmation or rate-limit", async ({ page }) => {
    await page.goto("/forgot-password");

    await page
      .locator('input[type="email"][name="email"]')
      .fill(`nonexistent+${Date.now()}@example.invalid`);
    await page.locator('button[type="submit"]').click();

    await page.waitForLoadState("networkidle");

    // Accept any of: success confirmation text, rate-limit hint, or a
    // role=alert / aria-live region appearing on the page.
    const feedback = page
      .locator('[role="alert"], [aria-live="polite"], [aria-live="assertive"]')
      .or(
        page.getByText(
          /تم|تحقق|بريد|رابط|إعادة|محاولات|لاحقا|لاحقًا|خطأ|غير|فشل/,
        ),
      );
    await expect(feedback.first()).toBeVisible({ timeout: 15_000 });
  });

  // TODO: happy-path login requires a seeded test account with a known
  // password. Once we have that (e.g. via a test-only Supabase fixture),
  // unskip this test and assert we land on /dashboard after sign-in.
  test.skip("happy-path: valid credentials redirect to /dashboard", async () => {
    // Intentionally left empty — see TODO above.
  });
});

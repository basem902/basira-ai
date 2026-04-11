import { test, expect } from "./fixtures";

const PROTECTED_ROUTES = [
  "/dashboard",
  "/insights",
  "/watchlists",
  "/pricing",
  "/reports",
  "/investment-memos",
  "/admin/imports",
] as const;

test.describe("protected routes redirect unauthenticated users", () => {
  for (const route of PROTECTED_ROUTES) {
    test(`${route} redirects to /login?redirectTo=${encodeURIComponent(route)}`, async ({ request }) => {
      const response = await request.get(route, { maxRedirects: 0 });
      expect(response.status()).toBe(307);
      const location = response.headers()["location"];
      expect(location).toBeTruthy();
      // Next.js rewrites the location as a relative URL; normalise by parsing.
      const url = new URL(location!, "http://localhost");
      expect(url.pathname).toBe("/login");
      expect(url.searchParams.get("redirectTo")).toBe(route);
    });
  }

  test("/icon.png is NOT intercepted by the auth redirect", async ({ request }) => {
    const response = await request.get("/icon.png", { maxRedirects: 0 });
    // Must not be a 307 auth redirect. Could be 200 (if served) or 404 (if absent).
    expect(response.status()).not.toBe(307);
    expect([200, 404]).toContain(response.status());
  });

  test("/manifest.webmanifest returns 200 directly (not intercepted)", async ({ request }) => {
    const response = await request.get("/manifest.webmanifest", { maxRedirects: 0 });
    expect(response.status()).toBe(200);
  });
});

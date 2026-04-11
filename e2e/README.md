# E2E Tests (Playwright)

End-to-end smoke tests for basira-ai, powered by `@playwright/test`.

## Running

```bash
# Start the dev server in one terminal:
npm run dev

# Then, in another terminal:
npm run test:e2e            # headless run, list + HTML report
npm run test:e2e:ui         # interactive UI mode
```

By default tests hit `http://localhost:3000`. Override via
`PLAYWRIGHT_BASE_URL=https://staging.example.com npm run test:e2e`.

## Prerequisites

- Node + dependencies installed (`npm install`)
- Chromium browser downloaded by Playwright (already in devDeps)
- A running dev server on port 3000 (the config sets
  `reuseExistingServer: true` so it will use yours if one is up)

## What's covered

- **public-pages.spec.ts** — landing page RTL/lang, `/login`, `/signup`,
  `/forgot-password` form shape, and `/manifest.webmanifest` JSON
- **protected-redirects.spec.ts** — unauthenticated visits to app routes
  (`/dashboard`, `/insights`, `/watchlists`, `/pricing`, `/reports`,
  `/investment-memos`, `/admin/imports`) redirect with 307 to
  `/login?redirectTo=<route>`. Also asserts static assets
  (`/icon.png`, `/manifest.webmanifest`) are not auth-gated.
- **auth.spec.ts** — negative login with a wrong password, and the
  forgot-password flow with a bogus email. The happy-path login test is
  `test.skip`'d until we seed a test user.

## Adding tests

Create a new `*.spec.ts` file under `e2e/` and import from `./fixtures`:

```ts
import { test, expect } from "./fixtures";

test("my new check", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/بصيرة/);
});
```

Keep fixtures in `e2e/fixtures.ts`. Expand that file when we need
authenticated-page fixtures backed by seeded Supabase users.

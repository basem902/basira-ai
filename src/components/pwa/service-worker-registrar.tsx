"use client";

/**
 * PWA Service Worker registration — DISABLED for now.
 *
 * On Android, registering a SW + having a manifest with display:"standalone"
 * causes Chrome to show a "Add to Home Screen" prompt, which then triggers
 * Google Play Protect warnings ("تم حظر تطبيق غير آمن") because the app
 * isn't signed via Play Store.
 *
 * Re-enable when:
 * 1. The manifest display is set back to "standalone"
 * 2. The app is wrapped in a TWA and published on Play Store, OR
 * 3. You accept the Play Protect warning as acceptable UX
 */
export function ServiceWorkerRegistrar() {
  // No-op — SW registration disabled to prevent Play Protect warnings
  return null;
}

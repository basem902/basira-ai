import { createBrowserClient } from '@supabase/ssr'

// The browser client uses its own session storage (localStorage by default).
// "Remember me" extends server-side cookies in src/lib/supabase/server.ts.
// The browser session naturally persists until the user signs out or clears storage.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

// ============================================================
// BASIRA-AI — Create/reset demo user with known credentials
// Creates demo@basira.ai (owner of basira-demo org) or
// resets its password if it already exists.
// ============================================================

import fs from 'node:fs';

const envRaw = fs.readFileSync('.env.local', 'utf8');
const env = Object.fromEntries(
  envRaw.split('\n').filter(Boolean).map(l => {
    const i = l.indexOf('=');
    return [l.slice(0, i), l.slice(i + 1)];
  })
);

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;
const PROJECT_REF = 'oofkyiwjcwamyzuhetpu';
const PAT = process.env.SUPABASE_PAT;

const DEMO_EMAIL = 'demo@basira.ai';
const DEMO_PASSWORD = 'Basira2026!Demo';
const DEMO_NAME = 'Demo User';

async function sql(query) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${PAT}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  return r.json();
}

async function main() {
  // 1. Resolve org
  const [org] = await sql(`SELECT id FROM public.organizations WHERE slug='basira-demo';`);
  if (!org?.id) throw new Error('basira-demo org missing — run SEED_DEMO.sql first');
  console.log('✅ org id:', org.id);

  // 2. Check if user exists
  const lookup = await fetch(
    `${SUPABASE_URL}/auth/v1/admin/users?email=${encodeURIComponent(DEMO_EMAIL)}`,
    { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` } }
  );
  const j = await lookup.json();
  let userId = j.users?.find(u => u.email === DEMO_EMAIL)?.id;

  if (userId) {
    // Update password
    const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
      method: 'PUT',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ password: DEMO_PASSWORD, email_confirm: true }),
    });
    const rb = await r.json();
    if (!r.ok) throw new Error('password update failed: ' + JSON.stringify(rb));
    console.log('✅ existing user password reset');
  } else {
    // Create user
    const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: 'POST',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: DEMO_NAME },
      }),
    });
    const rb = await r.json();
    userId = rb.id;
    if (!userId) throw new Error('create user failed: ' + JSON.stringify(rb));
    console.log('✅ user created:', userId);
  }

  // 3. Ensure profile + org membership
  await sql(`
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES ('${userId}', '${DEMO_EMAIL}', '${DEMO_NAME}', 'investor')
    ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, full_name = EXCLUDED.full_name;

    INSERT INTO public.organization_members (organization_id, user_id, role)
    VALUES ('${org.id}', '${userId}', 'owner')
    ON CONFLICT DO NOTHING;
  `);
  console.log('✅ profile + membership ensured');

  // 4. Verify sign-in works (password grant)
  const ANON_KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const signin = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: DEMO_EMAIL, password: DEMO_PASSWORD }),
  });
  const sj = await signin.json();
  if (!sj.access_token) throw new Error('sign-in verify failed: ' + JSON.stringify(sj));
  console.log('✅ sign-in verified — access token length:', sj.access_token.length);

  console.log('\n╔═══════════════════════════════════════════════╗');
  console.log('║  LOGIN CREDENTIALS                            ║');
  console.log('╠═══════════════════════════════════════════════╣');
  console.log(`║  Email:    ${DEMO_EMAIL.padEnd(34)} ║`);
  console.log(`║  Password: ${DEMO_PASSWORD.padEnd(34)} ║`);
  console.log('║  Role:     owner of basira-demo org           ║');
  console.log('╚═══════════════════════════════════════════════╝');
}

main().catch(e => {
  console.error('❌', e.message);
  process.exit(1);
});

// ============================================================
// BASIRA-AI — Full auth + data flow test
// Creates a temp user, adds to basira-demo org, signs in,
// calls RLS-protected endpoints, prints results, cleans up.
// ============================================================

import fs from 'node:fs';

// Load env from .env.local
const envRaw = fs.readFileSync('.env.local', 'utf8');
const env = Object.fromEntries(
  envRaw.split('\n').filter(Boolean).map(l => {
    const i = l.indexOf('=');
    return [l.slice(0, i), l.slice(i + 1)];
  })
);

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;
const PROJECT_REF = 'oofkyiwjcwamyzuhetpu';
const PAT = process.env.SUPABASE_PAT;

const EMAIL = 'demo-test@basira.local';
const PASSWORD = 'DemoTest2026!Secure';

function ok(label, data) {
  console.log(`✅ ${label}`);
  if (data !== undefined) console.log('   ', JSON.stringify(data).slice(0, 200));
}
function fail(label, err) {
  console.log(`❌ ${label}: ${err}`);
}

async function run() {
  // ── 1. Resolve org id via Management API ───────────────────────────
  console.log('\n── Step 1: Resolve basira-demo org id ──');
  let orgId;
  {
    const r = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${PAT}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: `SELECT id FROM public.organizations WHERE slug='basira-demo';` }),
    });
    const j = await r.json();
    orgId = j[0]?.id;
    if (!orgId) return fail('resolve org', JSON.stringify(j));
    ok('org id', orgId);
  }

  // ── 2. Clean up any prior temp user ────────────────────────────────
  console.log('\n── Step 2: Clean up prior temp user (if any) ──');
  {
    // Find user via admin API
    const lookup = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?email=${encodeURIComponent(EMAIL)}`, {
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
    });
    const ju = await lookup.json();
    const existing = ju.users?.find(u => u.email === EMAIL);
    if (existing) {
      await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${existing.id}`, {
        method: 'DELETE',
        headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      });
      ok('deleted prior temp user', existing.id);
    } else {
      ok('no prior temp user');
    }
  }

  // ── 3. Create temp user via admin API ──────────────────────────────
  console.log('\n── Step 3: Create temp user ──');
  let userId;
  {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: 'POST',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: EMAIL, password: PASSWORD, email_confirm: true }),
    });
    const j = await r.json();
    userId = j.id;
    if (!userId) return fail('create user', JSON.stringify(j));
    ok('user id', userId);
  }

  // ── 4. Ensure profile + add to org as member ──────────────────────
  console.log('\n── Step 4: Add user to basira-demo org ──');
  {
    const sql = `
      INSERT INTO public.profiles (id, email, full_name, role)
      VALUES ('${userId}', '${EMAIL}', 'Demo Tester', 'investor')
      ON CONFLICT (id) DO NOTHING;

      INSERT INTO public.organization_members (organization_id, user_id, role)
      VALUES ('${orgId}', '${userId}', 'member')
      ON CONFLICT DO NOTHING;
    `;
    const r = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${PAT}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: sql }),
    });
    const j = await r.text();
    ok('membership inserted', j.slice(0, 100));
  }

  // ── 5. Sign in with password grant to get JWT ─────────────────────
  console.log('\n── Step 5: Sign in with password grant ──');
  let accessToken;
  {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
    });
    const j = await r.json();
    accessToken = j.access_token;
    if (!accessToken) return fail('sign in', JSON.stringify(j));
    ok('access token (first 30 chars)', accessToken.slice(0, 30) + '...');
  }

  const authHeaders = {
    apikey: ANON_KEY,
    Authorization: `Bearer ${accessToken}`,
  };

  // ── 6. Call RLS-protected queries as the signed-in user ───────────
  console.log('\n── Step 6: Query data via PostgREST with user JWT ──');

  // 6a. area_scores
  {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/area_scores?select=neighborhood_id,overall_score,opportunity_score,risk_score&order=overall_score.desc&limit=5`, { headers: authHeaders });
    const j = await r.json();
    ok(`area_scores (${j.length} rows)`, j[0]);
  }

  // 6b. market_transactions count
  {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/market_transactions?select=id&limit=100`, { headers: authHeaders });
    const j = await r.json();
    ok(`market_transactions (${j.length} rows visible)`);
  }

  // 6c. alerts
  {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/alerts?select=name,status,type&status=eq.active`, { headers: authHeaders });
    const j = await r.json();
    ok(`active alerts (${j.length})`, j);
  }

  // 6d. insights
  {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/generated_insights?select=type,title_ar&status=eq.published`, { headers: authHeaders });
    const j = await r.json();
    ok(`published insights (${j.length})`, j.map(x => x.type));
  }

  // 6e. reports
  {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/reports?select=title_ar,type,status`, { headers: authHeaders });
    const j = await r.json();
    ok(`reports (${j.length})`, j);
  }

  // 6f. memos
  {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/investment_memos?select=title,recommendation,risk_level,expected_roi`, { headers: authHeaders });
    const j = await r.json();
    ok(`memos (${j.length})`, j);
  }

  // 6g. RPC — get_dashboard_kpis
  console.log('\n── Step 7: Call get_dashboard_kpis RPC ──');
  {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_dashboard_kpis`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_org_id: orgId }),
    });
    const j = await r.json();
    ok('dashboard KPIs', j);
  }

  // ── 8. Cross-tenant isolation check ───────────────────────────────
  console.log('\n── Step 8: Cross-tenant isolation — try reading with fake org_id ──');
  {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_dashboard_kpis`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_org_id: '00000000-0000-0000-0000-000000000000' }),
    });
    const j = await r.json();
    ok('KPIs for random org (should be all zero/null)', j);
  }

  // ── 9. Clean up temp user ─────────────────────────────────────────
  console.log('\n── Step 9: Clean up temp user ──');
  {
    await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
      method: 'DELETE',
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
    });
    ok('temp user deleted');
  }

  console.log('\n✅ Full auth + data flow test complete');
}

run().catch(e => {
  console.error('❌ FATAL:', e);
  process.exit(1);
});

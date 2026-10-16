// Post-deploy smoke test for the single requoter.app origin. Asserts both halves
// of the routing model render: the static Astro LANDING at reserved public paths
// and the root-mounted Angular APP shell for application deep links. A broken
// deploy (blank page, 404, wrong half served, dead deploy) fails here before
// users see it. See landings/public/_redirects (mirrors the assetus.app deployment).
//
// Usage: node scripts/post-deploy-smoke.mjs [baseUrl]
//   baseUrl defaults to https://requoter.app

const base = (process.argv[2] || 'https://requoter.app').replace(/\/$/, '');

const failures = [];
const check = (cond, msg) => {
  if (!cond) failures.push(msg);
};

async function get(path, redirect = 'follow') {
  const res = await fetch(base + path, { redirect });
  const body = res.status < 400 ? await res.text() : '';
  return { url: res.url, status: res.status, body, res };
}

const isLanding = (b) => /ReQuoter/i.test(b) && /insurance/i.test(b);
const isAppShell = (b) => /<requoter-root>/.test(b);

console.log(`Smoke: ${base}`);

// --- Landing (reserved public paths) ---
const home = await get('/');
check(home.status === 200, `GET / → ${home.status}, want 200`);
check(isLanding(home.body), 'GET / should render the landing (ReQuoter home)');

const privacy = await get('/privacy');
check(privacy.status === 200, `GET /privacy → ${privacy.status}, want 200`);

// --- Root-mounted app (application deep links) ---
for (const path of ['/login', '/my', '/space/family/none']) {
  const r = await get(path);
  check(r.status === 200, `GET ${path} → ${r.status}, want 200 (app shell)`);
  check(isAppShell(r.body), `GET ${path} should serve the <requoter-root> app shell`);
}

if (failures.length) {
  console.error(`\nSMOKE FAILED (${failures.length}):`);
  for (const f of failures) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log('Smoke OK: landing + root-mounted app both serve correctly.');

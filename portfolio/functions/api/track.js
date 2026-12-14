// POST /api/track: saves one visit in the D1 database (binding name: DB).
// Location comes from Cloudflare (request.cf). The IP address is never stored.

const RETENTION_DAYS = 180;

const clip = (value, max) => String(value ?? '').slice(0, max);

function parseUserAgent(ua) {
  const device = /iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'mobile' : 'desktop';
  const browser =
    /Edg\//.test(ua) ? 'Edge' :
    /OPR\/|Opera/.test(ua) ? 'Opera' :
    /SamsungBrowser/.test(ua) ? 'Samsung Internet' :
    /Firefox\//.test(ua) ? 'Firefox' :
    /Chrome\//.test(ua) ? 'Chrome' :
    /Safari\//.test(ua) ? 'Safari' : 'Other';
  const os =
    /Windows/.test(ua) ? 'Windows' :
    /iPhone|iPad|iPod/.test(ua) ? 'iOS' :
    /Mac OS X/.test(ua) ? 'macOS' :
    /Android/.test(ua) ? 'Android' :
    /Linux/.test(ua) ? 'Linux' : 'Other';
  const isBot = /bot|crawl|spider|slurp|preview|headless|lighthouse|curl|wget|python/i.test(ua) ? 1 : 0;
  return { device, browser, os, isBot };
}

// Cloud and hosting networks (crawlers, link scanners, VPNs). Cloudflare, Akamai and
// Fastly are not listed: iCloud Private Relay uses them for real iPhone users.
const DATACENTER = /amazon|aws|google|microsoft|azure|oracle|ovh|hetzner|digitalocean|linode|akamai connected cloud|vultr|choopa|leaseweb|contabo|scaleway|alibaba|tencent|hosting|hosted|\bhost|datacenter|data center|colocation|\bcolo\b|servers\b|m247|egihosting/i;

export async function onRequestPost({ request, env, waitUntil }) {
  if (!env.DB) return new Response(null, { status: 204 });

  let body = {};
  try { body = await request.json(); } catch { /* empty or invalid body */ }

  const cf = request.cf || {};
  const ua = request.headers.get('user-agent') || '';
  const { device, browser, os, isBot } = parseUserAgent(ua);
  const ref = /^[a-z0-9_-]{1,40}$/i.test(body.ref || '') ? body.ref.toLowerCase() : '';

  // keep only the referrer's site and path, never its query string
  let referrer = '';
  try {
    if (body.referrer) { const r = new URL(body.referrer); referrer = r.hostname + r.pathname; }
  } catch { /* not a URL */ }

  await env.DB.prepare(
    `INSERT INTO visits (ts, page, ref, referrer, country, region, city, timezone, org, device, browser, os, lang, screen, is_bot)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    new Date().toISOString(),
    clip(body.page, 100),
    ref,
    clip(referrer, 200),
    clip(cf.country, 4),
    clip(cf.region, 80),
    clip(cf.city, 80),
    clip(cf.timezone, 60),
    clip(cf.asOrganization, 120),
    device, browser, os,
    clip(body.lang, 20),
    clip(body.screen, 20),
    isBot || (DATACENTER.test(cf.asOrganization || '') ? 1 : 0)
  ).run();

  // now and then, delete visits older than the retention period
  if (Math.random() < 0.05) {
    const cutoff = new Date(Date.now() - RETENTION_DAYS * 864e5).toISOString();
    waitUntil(env.DB.prepare('DELETE FROM visits WHERE ts < ?').bind(cutoff).run());
  }

  return new Response(null, { status: 204 });
}

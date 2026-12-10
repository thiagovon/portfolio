// GET /api/visits: lists recorded visits. Only for the owner:
// the request must send "Authorization: Bearer <ADMIN_TOKEN>" (secret set in Cloudflare).

async function sameSecret(given, expected) {
  // compare hashes so both sides have the same length, then compare in constant time
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(given)),
    crypto.subtle.digest('SHA-256', enc.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(a, b);
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

export async function onRequestGet({ request, env }) {
  if (!env.ADMIN_TOKEN || !env.DB) return json({ error: 'Server not configured' }, 500);

  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token || !(await sameSecret(token, env.ADMIN_TOKEN))) {
    await new Promise(r => setTimeout(r, 500)); // slow down password guessing
    return json({ error: 'Unauthorized' }, 401);
  }

  const url = new URL(request.url);
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '1000', 10) || 1000, 5000);
  const { results } = await env.DB.prepare('SELECT * FROM visits ORDER BY ts DESC LIMIT ?').bind(limit).all();
  return json({ visits: results });
}

import type { Database } from '../newsletter/service';

// Read-only proof of possession. No newsletter or deployment credentials are used.
const verifier = 'MCowBQYDK2VwAyEAOx16WtGGlcbIm1A6nsjlpxGuHjPOT8pPfnL3wlIMkmo=';
export async function report(request: Request, db?: Database, publicKey = verifier) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' };
  const deny = () => new Response(null, { status: 404, headers });
  const time = request.headers.get('X-Report-Time') ?? '';
  const signature = request.headers.get('X-Report-Signature') ?? '';
  if (
    request.method !== 'GET' ||
    request.url !== 'https://thejumpuniverse.com/api/reading/report' ||
    !/^\d{13}$/.test(time) ||
    Math.abs(Date.now() - Number(time)) > 60_000 ||
    !/^[A-Za-z0-9+/]{86}==$/.test(signature)
  )
    return deny();
  const bytes = (data: string) => Uint8Array.from(atob(data), (s) => s.charCodeAt(0));
  const key = await crypto.subtle.importKey('spki', bytes(publicKey), 'Ed25519', false, ['verify']);
  const valid = await crypto.subtle.verify(
    'Ed25519',
    key,
    bytes(signature),
    new TextEncoder().encode('jump-report-v1:' + time),
  );
  if (!valid) return deny();
  if (!db) return new Response(null, { status: 503, headers });
  const exists = await db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='reading_totals'")
    .first();
  const events = exists
    ? (
        await db
          .prepare(
            "SELECT day,article,action,total FROM reading_totals WHERE day>=date('now','-14 days') AND day<date('now') ORDER BY day,article,action",
          )
          .all()
      ).results
    : [];
  const campaigns = (
    await db
      .prepare(
        "SELECT c.slug,c.created_at,o.state,COUNT(o.id) AS total FROM newsletter_campaigns c LEFT JOIN newsletter_outbox o ON o.article_slug=c.slug AND o.kind='article' GROUP BY c.slug,c.created_at,o.state ORDER BY c.created_at DESC LIMIT 60",
      )
      .all()
  ).results;
  return Response.json({ asOf: new Date().toISOString(), events, campaigns }, { headers });
}

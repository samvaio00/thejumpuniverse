export const prerender = true;
export function GET() {
  return new Response('User-agent: *\nAllow: /\nDisallow: /lab/\nDisallow: /api/\nDisallow: /newsletter/confirm\nDisallow: /newsletter/unsubscribe\nSitemap: https://thejumpuniverse.com/sitemap.xml\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

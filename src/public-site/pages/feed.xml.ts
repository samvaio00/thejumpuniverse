import { articles, site, articleUrl, xml } from '../../content/publication';
export const prerender = true;
export function GET() {
  const items = [...articles].sort((a, b) => b.published.localeCompare(a.published)).map(article => `<item><title>${xml(article.title)}</title><link>${articleUrl(article.slug)}</link><guid isPermaLink="true">${articleUrl(article.slug)}</guid><description>${xml(article.description)}</description></item>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>The Jump Universe</title><link>${site}/</link><description>One changed law. Ten animated everyday experiments.</description><language>en</language>${items}</channel></rss>`, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}

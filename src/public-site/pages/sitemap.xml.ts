import tools from '../../../config/calculators.json';
import { articles, site, articleUrl, xml } from '../../content/publication';
export const prerender = true;
export function GET() {
  const entries = [{ url: site + '/', modified: articles.reduce((latest, article) => article.modified > latest ? article.modified : latest, '') },
    ...tools.map(t=>({url:site+'/calculators/'+t.slug+'/',modified:t.modified})),
    ...articles.map(article => ({ url: articleUrl(article.slug), modified: article.modified }))];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.map(entry => `<url><loc>${xml(entry.url)}</loc><lastmod>${entry.modified}</lastmod></url>`).join('')}</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}

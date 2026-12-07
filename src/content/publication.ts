import catalog from '../../config/articles.json';
export const site = 'https://thejumpuniverse.com';
export const articles = catalog.articles;
export const featured = articles.find(article => article.slug === catalog.featured)!;
if (!featured) throw new Error('Featured article must be published in the catalog');
export const articleUrl = (slug: string) => `${site}/articles/${slug}/`;
export const xml = (value: string) => value.replace(/[&<>"']/g, value => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[value]!));

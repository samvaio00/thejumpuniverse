import tools from '../../../config/calculators.json';
import { scenes } from '../../sound/model';
import { answers } from '../../gravity/answers';
import { articles, site, articleUrl } from '../../content/publication';
export const prerender = true;
export function GET() {
  return new Response(`# The Jump Universe\n\nInteractive scientific satire: each article changes one parameter and demonstrates ten everyday consequences with a shared control. Usual actions and adapted actions use the same altered conditions. Numerical results are conditional models, not observations of alternate worlds.\n\n## Calculators\n${tools.map(t=>`- [${t.name}](${site}/calculators/${t.slug}/) ${t.answer}`).join('\n')}\n\n## Experiments\n${articles.map(article => `- [${article.title}](${articleUrl(article.slug)}): ${article.description}`).join('\n')}\n\n## Speed of sound\n${scenes.map(a=>`- [${a.question}](${articleUrl('speed-of-sound')}#answer-${a.id}) ${a.text} [Source](${a.source})`).join('\n')}\n\n## Gravity questions and worked examples\n${answers.map(a=>`- [${a.question}](${articleUrl('gravity')}#answer-${a.id}) ${a.text} [Source](${a.source})`).join('\n')}\n\n## Scientific context\nEach scene includes its real-world reference, equations, assumptions, limits and external sources. Humor and character reactions are illustrative. Refer to those notes when quoting results.\n\n- [Sitemap](${site}/sitemap.xml)\n- [RSS feed](${site}/feed.xml)\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

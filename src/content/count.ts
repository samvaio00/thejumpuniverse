import { topics } from './poll';
import type { Database } from '../newsletter/service';
import catalog from '../../config/articles.json';

export async function recordReading(request: Request, db?: Database) {
  const url = new URL(request.url);
  const [, , , slug, action, ...rest] = url.pathname.split('/');
  if (
    request.method !== 'POST' ||
    request.headers.get('Origin') !== 'https://thejumpuniverse.com' ||
    request.headers.get('Sec-GPC') === '1' ||
    request.headers.get('DNT') === '1' ||
    rest.length ||
    url.search ||
    !catalog.articles.some((a) => a.slug === slug) ||
    ![
      'opened',
      'dial',
      'explored',
      'expanded',
      'prediction',
      'attempted',
      'daily',
      ...Object.keys(topics).map((k) => 'vote-' + k),
    ].includes(action)
  )
    return new Response(null, { status: 404 });
  if (!db) return new Response(null, { status: 503 });
  // Deliberately separate aggregate table, no member key or individual event records.
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS reading_totals(day TEXT, article TEXT, action TEXT, total INTEGER NOT NULL, PRIMARY KEY(day,article,action))',
    )
    .run();
  await db
    .prepare(
      "INSERT INTO reading_totals VALUES(date('now'),?,?,1) ON CONFLICT(day,article,action) DO UPDATE SET total=total+1",
    )
    .bind(slug, action)
    .run();
  return new Response(null, { status: 204 });
}

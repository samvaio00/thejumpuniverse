import catalog from '../../config/articles.json';
import { readBook, stamp, storageKey, rounds } from '../gravity/stamps';
import { attempt, apparatus } from '../gravity/attempts';

export const historyKey = 'jump:daily:gravity';
export const sceneKeys = catalog.articles
  .find((a) => a.slug === 'gravity')!
  .sceneIds.map((id) => 'jump:gravity:' + id);
export const keys = [storageKey, historyKey, ...sceneKeys];
export type Values = Record<string, string>;
export type Edit = { key: string; value: string | null };
export const dayMs = 86400000;
const firstDay = Date.UTC(2026, 11, 7) / dayMs;

export function days(raw: string | undefined, now: number) {
  const today = Math.floor(now / dayMs);
  return [
    ...new Set(
      (raw || '')
        .split(',')
        .map(Number)
        .filter((d) => Number.isInteger(d) && d >= firstDay && d <= today),
    ),
  ].sort((a, b) => a - b);
}

export function changeProgress(before: Values, edit: Edit, now: number, importing = false): Values {
  const next = { ...before };
  const { key, value } = edit;
  if (!keys.includes(key)) return next;
  if (value === null) {
    if (!importing) delete next[key];
    return next;
  }
  if (typeof value !== 'string' || value.length > 1024) return next;
  if (key === historyKey) {
    const recent = days(value, now).filter((d) => d >= Math.floor(now / dayMs) - 6);
    next[key] = days([before[key], ...recent].join(','), now).join(',');
  } else if (key === storageKey) {
    const incoming = readBook(value);
    let book = readBook(next[key] ?? null);
    for (const id of rounds) {
      const entry = incoming[id];
      if (!entry) continue;
      const { g, tries, value: v } = entry;
      const { min, max } = apparatus(id, g);
      if (tries <= 100000 && v >= min && v <= max && attempt(id, g, v).success)
        book = stamp(book, id, { g, tries, value: v });
    }
    next[key] = JSON.stringify(book);
  } else if (!(importing && next[key])) {
    const g = Number(value);
    if (g >= 4.9 && g <= 14.71) next[key] = g.toFixed(2);
  }
  return next;
}
export function stats(values: Values, now: number) {
  const list = days(values[historyKey], now);
  const today = Math.floor(now / dayMs);
  let best = 0,
    run = 0;
  list.forEach((d, i) => {
    run = d === list[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(run, best);
  });
  const current = list.length && list[list.length - 1] >= today - 1 ? run : 0;
  const book = readBook(values[storageKey] ?? null);
  const next = rounds.find((id) => !book[id]);
  return { current, best, total: list.length, next };
}

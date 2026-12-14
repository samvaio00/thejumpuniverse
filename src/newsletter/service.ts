import catalog from '../../config/articles.json';
import settings from '../../config/newsletter.json';
import { schema } from './schema';

export interface Statement {
  bind(...values: unknown[]): Statement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}
export interface Database { prepare(sql: string): Statement; exec(sql: string): Promise<unknown>; }
export interface NewsletterEnv {
  NEWSLETTER_DB?: Database;
  RESEND_API_KEY?: string;
  NEWSLETTER_SIGNING_KEY?: string;
  NEWSLETTER_PUBLISH_TOKEN?: string;
  NEWSLETTER_WEBHOOK_SECRET?: string;
  NEWSLETTER_POSTAL_ADDRESS?: string;
}
type Member = { id: string; email: string; created_at: number; confirmed_at: number | null; unsubscribed_at: number | null; confirm_nonce: string; confirm_expires: number; requested_at: number; unsubscribe_nonce: string };
type Delivery = { id: string; member_id: string; dedupe_key: string; kind: string; article_slug: string | null; payload: string | null; state: string; created_at: number; attempted_at: number | null; uncertain_since: number | null; provider_id: string | null };
const site = 'https://thejumpuniverse.com';
const allowedOrigins = new Set([site, 'https://jump-gravity-review.samvaio.workers.dev']);
const day = 86_400_000;
const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));
const encode = (bytes: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
function decode(value: string) { return Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), char => char.charCodeAt(0)); }

export function createNewsletter(env: NewsletterEnv, options: { enabled?: boolean; postalAddress?: string; now?: () => number; fetcher?: typeof fetch } = {}) {
  const now = options.now ?? Date.now;
  const fetcher = options.fetcher ?? fetch;
  const db = env.NEWSLETTER_DB;
  const enabled = options.enabled ?? settings.enabled;
  const postalAddress = options.postalAddress ?? env.NEWSLETTER_POSTAL_ADDRESS ?? '';
  let initialization: Promise<unknown> | undefined;
  const ready = () => enabled && !!postalAddress.trim() && !!db && !!env.RESEND_API_KEY && !!env.NEWSLETTER_WEBHOOK_SECRET && !!env.NEWSLETTER_PUBLISH_TOKEN && (env.NEWSLETTER_SIGNING_KEY?.length ?? 0) >= 32;
  const initialize = () => initialization ??= (async () => {
    // D1 exec treats newline-separated input differently from SQLite exec.
    // Each migration statement is prepared independently, including multiline DDL.
    for (const sql of schema.split(';').map(sql => sql.trim()).filter(Boolean)) {
      await db!.prepare(sql).run();
    }
  })();
  const query = (sql: string, ...values: unknown[]) => db!.prepare(sql).bind(...values);
  async function sign(purpose: string, member: Member) {
    const nonce = purpose === 'confirm' ? member.confirm_nonce : member.unsubscribe_nonce;
    const data = `${purpose}:${member.id}:${nonce}`;
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.NEWSLETTER_SIGNING_KEY!), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return `${member.id}.${nonce}.${encode(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)))}`;
  }
  async function authenticate(purpose: string, token: unknown) {
    if (typeof token !== 'string' || token.length > 300) return null;
    const parts = token.split('.');
    if (parts.length !== 3 || !parts.every(part => /^[A-Za-z0-9_-]{1,100}$/.test(part))) return null;
    const member = await query('SELECT * FROM newsletter_members WHERE id = ?', parts[0]).first<Member>();
    if (!member || (purpose === 'confirm' ? member.confirm_nonce : member.unsubscribe_nonce) !== parts[1]) return null;
    try {
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.NEWSLETTER_SIGNING_KEY!), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
      const valid = await crypto.subtle.verify('HMAC', key, decode(parts[2]), new TextEncoder().encode(`${purpose}:${member.id}:${parts[1]}`));
      return valid ? member : null;
    } catch { return null; }
  }
  async function message(member: Member, kind: string, slug?: string) {
    const unsubscribe = await sign('unsubscribe', member);
    const manage = `${site}/newsletter/unsubscribe/#token=${unsubscribe}`;
    const article = catalog.articles.find(article => article.slug === slug) ?? catalog.articles.find(article => article.slug === catalog.featured)!;
    const confirm = `${site}/newsletter/confirm/#token=${await sign('confirm', member)}`;
    const title = kind === 'confirmation' ? 'Confirm your Jump Universe subscription' : kind === 'welcome' ? 'Welcome to The Jump Universe' : article.title;
    const intro = kind === 'confirmation' ? 'Please confirm that you want one new science experiment in your inbox each week. Nothing is subscribed until you confirm.' : kind === 'welcome' ? 'Your subscription is confirmed. Start with our latest experiment, and we’ll send new ones as they are published.' : article.description;
    const url = kind === 'confirmation' ? confirm : `${site}/articles/${article.slug}/`;
    const action = kind === 'confirmation' ? 'Confirm my subscription' : 'Explore all ten experiments';
    return { from: settings.from, to: [member.email], subject: title,
      html: `<h1>${escape(title)}</h1><p>${escape(intro)}</p><p><a href="${url}">${action}</a></p><p>The Jump Universe · one changed law, ten everyday experiments.</p><p><a href="${manage}">Unsubscribe or delete your subscription data</a></p><p>${escape(postalAddress)}</p>`,
      text: `${title}\n\n${intro}\n\n${action}: ${url}\n\nUnsubscribe or delete your data: ${manage}\n\n${postalAddress}`,
      headers: { 'List-Unsubscribe': `<${site}/api/newsletter/unsubscribe?token=${unsubscribe}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      tags: [{ name: 'publication', value: 'thejumpuniverse' }],
    };
  }
  async function enqueue(member: Member, kind: string, slug?: string) {
    const dedupe = kind === 'confirmation' ? `confirm:${member.id}:${member.confirm_nonce}` : `article:${slug}:${member.id}`;
    const id = crypto.randomUUID();
    await query('INSERT OR IGNORE INTO newsletter_outbox(id,member_id,dedupe_key,kind,article_slug,payload,created_at) VALUES(?,?,?,?,?,?,?)', id, member.id, dedupe, kind, slug ?? null, JSON.stringify(await message(member, kind, slug)), now()).run();
    return (await query('SELECT * FROM newsletter_outbox WHERE dedupe_key = ?', dedupe).first<Delivery>())!;
  }
  async function deliver(delivery: Delivery): Promise<'sent' | 'pending' | 'failed'> {
    if (delivery.state === 'sent') return 'sent';
    if (['cancelled', 'reconcile'].includes(delivery.state)) return 'failed';
    const member = await query('SELECT * FROM newsletter_members WHERE id = ?', delivery.member_id).first<Member>();
    if (!member || (delivery.kind !== 'confirmation' && (!member.confirmed_at || member.unsubscribed_at))) {
      await query("UPDATE newsletter_outbox SET state='cancelled',payload=NULL WHERE id=?", delivery.id).run(); return 'failed';
    }
    if (delivery.kind === 'confirmation' && (member.confirm_expires < now() || delivery.dedupe_key !== `confirm:${member.id}:${member.confirm_nonce}` || (member.confirmed_at && !member.unsubscribed_at))) {
      await query("UPDATE newsletter_outbox SET state='cancelled',payload=NULL WHERE id=?", delivery.id).run(); return 'failed';
    }
    if (delivery.uncertain_since && now() - delivery.uncertain_since >= day) {
      await query("UPDATE newsletter_outbox SET state='reconcile',error_code='acceptance_unknown' WHERE id=?", delivery.id).run(); return 'failed';
    }
    const claimed = await query("UPDATE newsletter_outbox SET state='sending',attempted_at=?,uncertain_since=COALESCE(uncertain_since,?) WHERE id=? AND (state IN ('queued','retry') OR (state='sending' AND attempted_at < ?)) RETURNING id", now(), now(), delivery.id, now() - 120_000).first();
    if (!claimed) return 'pending';
    const budgetDay = Math.floor(now() / day);
    const reserved = await query('SELECT delivery_id FROM newsletter_send_budget WHERE day=? AND delivery_id=?', budgetDay, delivery.id).first();
    const allocation = reserved ?? await query('INSERT OR IGNORE INTO newsletter_send_budget(day,delivery_id) SELECT ?,? WHERE (SELECT COUNT(*) FROM newsletter_send_budget WHERE day=?) < ? RETURNING delivery_id', budgetDay, delivery.id, budgetDay, settings.dailySendLimit).first();
    if (!allocation) {
      await query("UPDATE newsletter_outbox SET state='retry',uncertain_since=?,error_code='daily_budget' WHERE id=?", delivery.uncertain_since, delivery.id).run(); return 'pending';
    }
    try {
      const response = await fetcher('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `jump-${delivery.id}` }, body: delivery.payload!, signal: AbortSignal.timeout(15_000) });
      if (!response.ok) {
        await query("UPDATE newsletter_outbox SET state='retry',error_code=?,uncertain_since=CASE WHEN ? THEN COALESCE(uncertain_since,?) ELSE ? END WHERE id=?", `provider_${response.status}`, response.status >= 500 ? 1 : 0, now(), delivery.uncertain_since, delivery.id).run();
        return response.status >= 500 || response.status === 429 ? 'pending' : 'failed';
      }
      const result = await response.json() as { id?: unknown };
      if (typeof result.id !== 'string') throw new Error('Provider acceptance is unknown');
      await query("UPDATE newsletter_outbox SET state='sent',provider_id=?,payload=NULL,error_code=NULL,uncertain_since=NULL WHERE id=?", result.id, delivery.id).run();
      return 'sent';
    } catch {
      await query("UPDATE newsletter_outbox SET state='retry',uncertain_since=COALESCE(uncertain_since,?),error_code='acceptance_unknown' WHERE id=?", delivery.attempted_at ?? now(), delivery.id).run();
      return 'pending';
    }
  }
  async function limit(request: Request) {
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const key = encode(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${env.NEWSLETTER_SIGNING_KEY}:${ip}`)));
    const result = await query('INSERT INTO newsletter_rate_limits(key,window_start,hits) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN window_start<? THEN 1 ELSE hits+1 END,window_start=CASE WHEN window_start<? THEN ? ELSE window_start END RETURNING hits', key, now(), now() - 600_000, now() - 600_000, now()).first<{ hits: number }>();
    return (result?.hits ?? 99) <= 5;
  }
  async function input(request: Request) {
    if (Number(request.headers.get('Content-Length') ?? 0) > 4096) throw new Error('Request too large');
    const text = await request.text(); if (text.length > 4096) throw new Error('Request too large');
    const value = request.headers.get('Content-Type')?.includes('application/json') ? JSON.parse(text) : Object.fromEntries(new URLSearchParams(text));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid request');
    return value;
  }
  async function api(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const headers: Record<string, string> = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' };
    if (origin && allowedOrigins.has(origin)) Object.assign(headers, { 'Access-Control-Allow-Origin': origin, Vary: 'Origin', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization' });
    const reply = (status: number, value: unknown) => new Response(status === 204 ? null : JSON.stringify(value), { status, headers });
    if (request.method === 'OPTIONS') return reply(origin && allowedOrigins.has(origin) ? 204 : 403, null);
    if (url.pathname === '/api/newsletter/status' && request.method === 'GET') return reply(200, { enabled: ready() });
    if (request.method !== 'POST') return reply(405, { error: 'Use POST for this action.' });
    if (!ready()) return reply(503, { error: 'Email updates are temporarily unavailable. Please try again later.' });
    if (url.pathname === '/api/newsletter/events') {
      if (!env.NEWSLETTER_WEBHOOK_SECRET) return reply(503, { error: 'Webhook not configured.' });
      const id = request.headers.get('svix-id');
      const timestamp = request.headers.get('svix-timestamp');
      const signatures = request.headers.get('svix-signature') ?? '';
      if (!id || !timestamp || !/^\d+$/.test(timestamp) || Math.abs(now() - Number(timestamp) * 1000) > 300_000) return reply(401, { error: 'Invalid event.' });
      const raw = await request.text();
      if (raw.length > 65_536) return reply(413, { error: 'Event too large.' });
      let verified = false;
      try {
        const key = await crypto.subtle.importKey('raw', decode(env.NEWSLETTER_WEBHOOK_SECRET.replace(/^whsec_/, '')), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
        for (const signature of signatures.split(' ')) {
          const [version, value] = signature.split(',');
          if (version === 'v1' && value && await crypto.subtle.verify('HMAC', key, decode(value), new TextEncoder().encode(`${id}.${timestamp}.${raw}`))) verified = true;
        }
      } catch { /* Invalid capabilities never disclose provider details. */ }
      if (!verified) return reply(401, { error: 'Invalid event.' });
      let event: { type?: string; data?: { email_id?: string } };
      try { event = JSON.parse(raw); } catch { return reply(400, { error: 'Invalid event.' }); }
      if (['email.bounced', 'email.complained'].includes(event.type ?? '') && typeof event.data?.email_id === 'string') {
        await initialize();
        const delivery = await query('SELECT member_id FROM newsletter_outbox WHERE provider_id=?', event.data.email_id).first<{ member_id: string }>();
        if (delivery) {
          await query('UPDATE newsletter_members SET unsubscribed_at=?,confirm_expires=0 WHERE id=?', now(), delivery.member_id).run();
          await query("UPDATE newsletter_outbox SET state='cancelled',payload=NULL WHERE member_id=? AND state!='sent'", delivery.member_id).run();
        }
      }
      return reply(200, { received: true });
    }
    if (url.pathname !== '/api/newsletter/unsubscribe' && url.pathname !== '/api/newsletter/publish' && (!origin || !allowedOrigins.has(origin))) return reply(403, { error: 'Please use the subscription form on The Jump Universe.' });
    await initialize();
    let data: Record<string, unknown>;
    try { data = await input(request); } catch { return reply(400, { error: 'Please check the request and try again.' }); }
    if (url.pathname === '/api/newsletter/subscribe') {
      if (!await limit(request)) return reply(429, { error: 'Please wait a few minutes before trying again.' });
      if (data.website) return reply(202, { pending: true });
      const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
      if (email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || (data.consent !== true && data.consent !== 'yes')) return reply(400, { error: 'Enter a valid email and agree to receive the weekly newsletter.' });
      let member = await query('SELECT * FROM newsletter_members WHERE email=?', email).first<Member>();
      if (member?.confirmed_at && !member.unsubscribed_at) return reply(202, { pending: true });
      if (member && now() - member.requested_at < 900_000) return reply(202, { pending: true });
      if (!member) {
        const id = crypto.randomUUID();
        await query('INSERT OR IGNORE INTO newsletter_members(id,email,created_at,confirm_nonce,confirm_expires,requested_at,unsubscribe_nonce) VALUES(?,?,?,?,?,?,?)', id, email, now(), crypto.randomUUID(), now() + 2 * day, now(), crypto.randomUUID()).run();
      } else {
        await query('UPDATE newsletter_members SET confirm_nonce=?,confirm_expires=?,requested_at=? WHERE id=?', crypto.randomUUID(), now() + 2 * day, now(), member.id).run();
      }
      member = (await query('SELECT * FROM newsletter_members WHERE email=?', email).first<Member>())!;
      const result = await deliver(await enqueue(member, 'confirmation'));
      return result === 'failed' ? reply(503, { error: 'The confirmation email could not be sent. Please try again later.' }) : reply(202, { pending: true });
    }
    if (url.pathname === '/api/newsletter/confirm') {
      const member = await authenticate('confirm', data.token);
      if (!member || member.confirm_expires < now()) return reply(400, { error: 'This confirmation link has expired. Please sign up again.' });
      if (member.unsubscribed_at && member.requested_at <= member.unsubscribed_at) return reply(400, { error: 'Please sign up again to restart your subscription.' });
      await query('UPDATE newsletter_members SET confirmed_at=CASE WHEN unsubscribed_at IS NOT NULL THEN ? ELSE COALESCE(confirmed_at,?) END,unsubscribed_at=NULL WHERE id=?', now(), now(), member.id).run();
      const active = (await query('SELECT * FROM newsletter_members WHERE id=?', member.id).first<Member>())!;
      const slug = catalog.featured;
      await deliver(await enqueue(active, 'welcome', slug));
      return reply(200, { confirmed: true });
    }
    if (url.pathname === '/api/newsletter/unsubscribe') {
      const member = await authenticate('unsubscribe', data.token ?? url.searchParams.get('token'));
      if (!member) return reply(400, { error: 'This subscription link is not valid.' });
      if (data.delete === true) await query('DELETE FROM newsletter_members WHERE id=?', member.id).run();
      else {
        await query('UPDATE newsletter_members SET unsubscribed_at=?,confirm_expires=0 WHERE id=?', now(), member.id).run();
        await query("UPDATE newsletter_outbox SET state='cancelled',payload=NULL WHERE member_id=? AND state!='sent'", member.id).run();
      }
      return reply(200, { unsubscribed: true, deleted: data.delete === true });
    }
    if (url.pathname === '/api/newsletter/publish') {
      if (!env.NEWSLETTER_PUBLISH_TOKEN || request.headers.get('Authorization') !== `Bearer ${env.NEWSLETTER_PUBLISH_TOKEN}`) return reply(401, { error: 'Not authorized.' });
      if (typeof data.source !== 'string' || !/^[a-f0-9]{40}$/.test(data.source)) return reply(400, { error: 'A verified release source is required.' });
      const members = (await query('SELECT * FROM newsletter_members WHERE confirmed_at IS NOT NULL AND unsubscribed_at IS NULL').all<Member>()).results;
      let queued = 0;
      for (const article of catalog.articles) {
        await query('INSERT OR IGNORE INTO newsletter_campaigns(slug,source_sha,created_at) VALUES(?,?,?)', article.slug, data.source, now()).run();
        const campaign = (await query('SELECT created_at FROM newsletter_campaigns WHERE slug=?', article.slug).first<{ created_at: number }>())!;
        // Re-enter incomplete campaigns safely; dedupe keys survive retries and releases.
        for (const member of members) {
          if (member.confirmed_at! >= campaign.created_at) continue;
          await enqueue(member, 'article', article.slug); queued++;
        }
      }
      return reply(202, { queued });
    }
    return reply(404, { error: 'Not found.' });
  }
  async function scheduled() {
    if (!db) return { sent: 0 };
    await initialize();
    await query('DELETE FROM newsletter_send_budget WHERE day<?', Math.floor(now() / day) - 7).run();
    await query('DELETE FROM newsletter_rate_limits WHERE window_start<?', now() - day).run();
    await query('DELETE FROM newsletter_members WHERE confirmed_at IS NULL AND created_at<?', now() - 7 * day).run();
    if (!ready()) return { sent: 0 };
    const jobs = (await query("SELECT * FROM newsletter_outbox WHERE state IN ('queued','retry') OR (state='sending' AND attempted_at<?) ORDER BY created_at LIMIT 5", now() - 120_000).all<Delivery>()).results;
    let sent = 0;
    for (const job of jobs) if (await deliver(job) === 'sent') sent++;
    return { sent };
  }
  return { api, scheduled, ready };
}

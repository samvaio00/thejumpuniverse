import settings from '../../config/newsletter.json';
import type { Database, NewsletterEnv } from '../newsletter/service';
import { changeProgress, keys, dayMs, type Values } from './progress';

const site = 'https://thejumpuniverse.com';
const session = '__Host-jump-session';
const pending = '__Host-jump-pending';
const ttl = 30 * dayMs;
const schema = [
  'CREATE TABLE IF NOT EXISTS passport_settings(id INTEGER PRIMARY KEY CHECK(id=1), lookup_key TEXT NOT NULL)',
  "CREATE TABLE IF NOT EXISTS passport_accounts(id TEXT PRIMARY KEY, identity TEXT UNIQUE NOT NULL, progress TEXT NOT NULL DEFAULT '{}', revision INTEGER NOT NULL DEFAULT 0)",
  'CREATE TABLE IF NOT EXISTS passport_links(browser TEXT PRIMARY KEY, proof TEXT NOT NULL, identity TEXT NOT NULL, expires INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS passport_sessions(proof TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES passport_accounts(id) ON DELETE CASCADE, expires INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS passport_session_owner ON passport_sessions(account)',
  'CREATE TABLE IF NOT EXISTS passport_limits(key TEXT PRIMARY KEY, expires INTEGER NOT NULL, hits INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS newsletter_send_budget(day INTEGER NOT NULL,delivery_id TEXT NOT NULL,PRIMARY KEY(day,delivery_id))',
];
const initialized = new WeakMap<Database, Promise<void>>();
async function init(db: Database) {
  if (!initialized.has(db))
    initialized.set(
      db,
      (async () => {
        for (const sql of schema) await db.prepare(sql).run();
        // A separate persistent lookup key keeps account identity stable when mail credentials rotate.
        await db.prepare('INSERT OR IGNORE INTO passport_settings VALUES(1,?)').bind(random()).run();
      })(),
    );
  try {
    await initialized.get(db);
  } catch (error) {
    initialized.delete(db);
    throw error;
  }
}
export async function expireAccounts(db: Database) {
  await init(db);
  for (const table of ['passport_links', 'passport_sessions', 'passport_limits'])
    await db
      .prepare('DELETE FROM ' + table + ' WHERE expires<=?')
      .bind(Date.now())
      .run();
}
const hex = (array: ArrayBuffer) =>
  Array.from(new Uint8Array(array), (b) => b.toString(16).padStart(2, '0')).join('');
const random = (length = 32) => hex(crypto.getRandomValues(new Uint8Array(length)).buffer);
const encoder = new TextEncoder();
const hash = async (s: string) => hex(await crypto.subtle.digest('SHA-256', encoder.encode(s)));
function cookie(name: string, secret: string, age: number) {
  return name + '=' + secret + '; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=' + age;
}
function reply(status: number, body: unknown = {}, cookies: string[] = []) {
  const headers = new Headers({
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex',
    Vary: 'Cookie',
  });
  for (const value of cookies) headers.append('Set-Cookie', value);
  return Response.json(body, { status, headers });
}
type Account = { id: string; progress: string; revision: number };
export async function accountApi(
  request: Request,
  env: NewsletterEnv,
  now = Date.now(),
  send: typeof fetch = fetch,
) {
  const url = new URL(request.url);
  const action = url.pathname.slice('/api/passport/'.length);
  const db = env.NEWSLETTER_DB;
  const invalid = () => reply(400);
  const expired = () => reply(401);
  if (
    url.origin !== site ||
    url.search ||
    !['session', 'request', 'verify', 'sync', 'logout', 'delete'].includes(action)
  )
    return reply(404);
  if (
    request.method !== 'POST' ||
    request.headers.get('Origin') !== site ||
    request.headers.get('Content-Type') !== 'application/json'
  )
    return reply(403);
  if (!db || (action === 'request' && !env.RESEND_API_KEY)) return reply(503);
  if (Number(request.headers.get('Content-Length')) > 8192) return invalid();
  const raw = await request.text();
  if (raw.length > 8192) return invalid();
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return invalid();
  }
  if (!body || typeof body !== 'object') return invalid();
  const read = (name: string) =>
    (request.headers.get('Cookie') ?? '')
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(name + '='))
      ?.slice(name.length + 1) ?? '';
  const token = read(session);
  if (action === 'session' && !token) return reply(200, { account: null });
  await init(db);
  const q = (sql: string, ...args: unknown[]) => db.prepare(sql).bind(...args);
  const proof = await hash(token);
  const result = (row: Account, cookies: string[] = []) =>
    reply(200, { account: row.id, progress: JSON.parse(row.progress), revision: row.revision }, cookies);
  async function limit(key: string, period: number, max: number) {
    const row = await q(
      'INSERT INTO passport_limits VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END,hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END RETURNING hits',
      key,
      now + period,
      now,
      now,
    ).first<{ hits: number }>();
    return row && row.hits <= max;
  }
  if (action === 'request') {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!/^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(email) || email.length > 254) return invalid();
    const settingsRow = await db
      .prepare('SELECT lookup_key FROM passport_settings WHERE id=1')
      .first<{ lookup_key: string }>();
    if (!settingsRow) return reply(503);
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(settingsRow.lookup_key),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    );
    const digest = async (value: string) =>
      hex(await crypto.subtle.sign('HMAC', key, encoder.encode('passport:v1:' + value)));
    const identity = await digest('email:' + email);
    if (
      !(await limit(await digest('ip:' + request.headers.get('CF-Connecting-IP')), 3600000, 12)) ||
      !(await limit('minute:' + identity, 60000, 1)) ||
      !(await limit('hour:' + identity, 3600000, 4))
    )
      return reply(429);
    const id = crypto.randomUUID(),
      day = Math.floor(now / dayMs);
    // Reserve part of the shared free-tier budget for publication and confirmation mail.
    if (!(await limit('budget:' + day, dayMs, 40))) return reply(429);
    if (
      !(await q(
        'INSERT INTO newsletter_send_budget(day,delivery_id) SELECT ?,? WHERE (SELECT COUNT(*) FROM newsletter_send_budget WHERE day=?)<? RETURNING delivery_id',
        day,
        id,
        day,
        settings.dailySendLimit,
      ).first())
    )
      return reply(429);
    const browser = random(),
      code = random(10);
    const link = site + '/articles/gravity/#passport-login=' + code;
    await q(
      'INSERT INTO passport_links(browser,proof,identity,expires) VALUES(?,?,?,?)',
      await hash(browser),
      await hash(code),
      identity,
      now + 900000,
    ).run();
    const response = await send('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.RESEND_API_KEY,
        'Content-Type': 'application/json',
        'Idempotency-Key': 'passport-' + id,
      },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        from: settings.from,
        to: [email],
        subject: 'Sign in to your Universe Passport',
        text:
          'Open this link in the browser where you requested it. It expires in 15 minutes.\n\n' +
          link +
          '\n\nOr paste this code in the original tab: ' +
          code +
          '\n\nIf you did not request this, ignore this message. This does not subscribe you to emails.',
        html:
          '<h1>The Jump Universe</h1><p><a href="' +
          link +
          '">Sign in to your Universe Passport</a></p><p>Open the link in the browser where you requested it within 15 minutes. Or paste this code in the original tab.</p><p><strong>' +
          code +
          '</strong></p><p>If you did not request this, ignore this message. This does not subscribe you to emails.</p>',
      }),
    });
    if (!response.ok) return reply(503);
    return reply(200, { sent: true }, [cookie(pending, browser, 900)]);
  }
  if (action === 'verify') {
    const browser = await hash(read(pending));
    if (typeof body.code !== 'string' || !/^[a-f0-9]{20}$/.test(body.code)) return invalid();
    const link = await q(
      'DELETE FROM passport_links WHERE browser=? AND proof=? AND expires>? AND attempts<6 RETURNING identity',
      browser,
      await hash(body.code),
      now,
    ).first<{ identity: string }>();
    if (!link) {
      await q('UPDATE passport_links SET attempts=attempts+1 WHERE browser=?', browser).run();
      return expired();
    }
    await q(
      'INSERT OR IGNORE INTO passport_accounts(id,identity) VALUES(?,?)',
      crypto.randomUUID(),
      link.identity,
    ).run();
    for (let i = 0; i < 5; i++) {
      const row = await q('SELECT * FROM passport_accounts WHERE identity=?', link.identity).first<Account>();
      if (!row) return expired();
      let progress: Values = JSON.parse(row.progress);
      for (const name of keys)
        if (typeof body.guest?.[name] === 'string')
          progress = changeProgress(progress, { key: name, value: body.guest[name] }, now, true);
      const saved = await q(
        'UPDATE passport_accounts SET progress=?,revision=revision+1 WHERE id=? AND revision=? RETURNING *',
        JSON.stringify(progress),
        row.id,
        row.revision,
      ).first<Account>();
      if (!saved) continue;
      const secret = random();
      await q('DELETE FROM passport_sessions WHERE proof=?', proof).run();
      await q('INSERT INTO passport_sessions VALUES(?,?,?)', await hash(secret), row.id, now + ttl).run();
      return result(saved, [cookie(session, secret, ttl / 1000), cookie(pending, '', 0)]);
    }
    return reply(409);
  }
  const user = await q(
    'SELECT a.* FROM passport_accounts a JOIN passport_sessions s ON s.account=a.id WHERE s.proof=? AND s.expires>?',
    proof,
    now,
  ).first<Account>();
  if (action === 'session') return user ? result(user) : reply(200, { account: null });
  if (!user || body.account !== user.id) return expired();
  if (action === 'sync') {
    const edit = body.edit;
    if (!edit || !keys.includes(edit.key) || !(typeof edit.value === 'string' || edit.value === null))
      return invalid();
    let row: Account | null = user;
    for (let i = 0; i < 5 && row; i++) {
      const progress = changeProgress(JSON.parse(row.progress), edit, now);
      const updated = await q(
        'UPDATE passport_accounts SET progress=?,revision=revision+1 WHERE id=? AND revision=? RETURNING *',
        JSON.stringify(progress),
        row.id,
        row.revision,
      ).first<Account>();
      if (updated) return result(updated);
      row = await q('SELECT * FROM passport_accounts WHERE id=?', user.id).first<Account>();
    }
    return reply(409);
  }
  if (action === 'delete') {
    if (body.confirm !== true) return invalid();
    await q(
      'DELETE FROM passport_links WHERE identity=(SELECT identity FROM passport_accounts WHERE id=?)',
      user.id,
    ).run();
    await q('DELETE FROM passport_accounts WHERE id=?', user.id).run();
  } else await q('DELETE FROM passport_sessions WHERE proof=?', proof).run();
  return reply(200, { account: null }, [cookie(session, '', 0), cookie(pending, '', 0)]);
}

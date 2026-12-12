import { recordReading } from "../content/count";
import { afterEach, describe, expect, it } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createNewsletter, type Database, type Statement } from './service';
import { schema } from './schema';

const databases: DatabaseSync[] = [];
afterEach(() => { for (const db of databases.splice(0)) db.close(); });
function fixture() {
  const sql = new DatabaseSync(':memory:'); databases.push(sql);
  sql.exec('PRAGMA foreign_keys=ON');
  const db: Database = {
    async exec() { throw new Error('Use prepared statements for multiline D1 migrations'); },
    prepare(text) {
      let values: any[] = [];
      const statement: Statement = {
        bind(...args) { values = args; return statement; },
        async first<T>() { return (sql.prepare(text).get(...values) as T) ?? null; },
        async all<T>() { return { results: sql.prepare(text).all(...values) as T[] }; },
        async run() { return sql.prepare(text).run(...values); },
      };
      return statement;
    },
  };
  let time = Date.UTC(2026, 11, 7, 18);
  let fail = false;
  const calls: { key: string; body: any }[] = [];
  const fetcher = async (_url: any, init: any) => {
    calls.push({ key: init.headers['Idempotency-Key'], body: JSON.parse(init.body) });
    if (fail) throw new Error('Connection lost after possible acceptance');
    return Response.json({ id: `provider-${calls.length}` });
  };
  const env = { NEWSLETTER_DB: db, RESEND_API_KEY: 'test-only', NEWSLETTER_SIGNING_KEY: 'test-signing-secret-with-at-least-32-characters', NEWSLETTER_PUBLISH_TOKEN: 'test-publish', NEWSLETTER_WEBHOOK_SECRET: `whsec_${btoa('test-webhook-secret')}` };
  const service = createNewsletter(env, { enabled: true, postalAddress: 'Test address — no real delivery', now: () => time, fetcher: fetcher as typeof fetch });
  const api = (path: string, data: any = {}, headers = {}) => service.api(new Request(`https://thejumpuniverse.com/api/newsletter/${path}`, { method: 'POST', headers: { Origin: 'https://thejumpuniverse.com', 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(data) }));
  const token = (kind: string) => {
    const body = calls.find(call => call.body.subject.includes('Confirm'))!.body.text;
    return body.match(new RegExp(`/newsletter/${kind}/#token=([^\\s]+)`))![1];
  };
  const subscribe = (email = 'reader@example.test') => api('subscribe', { email, consent: true });
  return { sql, api, calls, token, subscribe, service, env, advance: (ms: number) => { time += ms; }, fail: (value: boolean) => { fail = value; } };
}

describe('newsletter consent and durable delivery', () => {
  it('keeps the migration and runtime schema identical', () => {
    expect(schema).toBe(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  });
  it('requires double opt-in, sends one welcome, and deduplicates publication', async () => {
    const f = fixture();
    expect((await f.subscribe()).status).toBe(202);
    expect(f.sql.prepare('SELECT confirmed_at FROM newsletter_members').get()!.confirmed_at).toBeNull();
    expect(f.calls).toHaveLength(1);
    const publish = () => f.api('publish', { source: 'a'.repeat(40) }, { Authorization: 'Bearer test-publish' });
    await publish(); expect(f.calls).toHaveLength(1);
    const token = f.token('confirm');
    expect((await f.api('confirm', { token })).status).toBe(200);
    await f.api('confirm', { token }); await publish(); await f.service.scheduled();
    expect(f.calls).toHaveLength(2);
    expect(f.calls[1].body.subject).toBe('Welcome to The Jump Universe');
    expect(f.sql.prepare("SELECT COUNT(*) AS total FROM newsletter_outbox WHERE state='sent'").get()!.total).toBe(2);
    expect(f.sql.prepare('SELECT payload FROM newsletter_outbox').all().every(row => row.payload === null)).toBe(true);
  });
  it('suppresses immediately, rejects old confirmation, and deletes all member delivery data', async () => {
    const f = fixture(); await f.subscribe();
    const confirm = f.token('confirm'), unsubscribe = f.token('unsubscribe');
    await f.api('confirm', { token: confirm });
    expect((await f.api('unsubscribe', { token: unsubscribe })).status).toBe(200);
    expect((await f.api('confirm', { token: confirm })).status).toBe(400);
    await f.api('unsubscribe', { token: unsubscribe, delete: true });
    expect(f.sql.prepare('SELECT * FROM newsletter_members').all()).toHaveLength(0);
    expect(f.sql.prepare('SELECT * FROM newsletter_outbox').all()).toHaveLength(0);
  });
  it('retries an uncertain acceptance with the same key and payload, then quarantines after 24h', async () => {
    const f = fixture(); f.fail(true); await f.subscribe();
    const original = f.calls[0];
    f.advance(180_000); await f.service.scheduled();
    expect(f.calls[1]).toEqual(original);
    f.advance(86_400_001); await f.service.scheduled();
    expect(f.calls).toHaveLength(2);
    expect(f.sql.prepare('SELECT state FROM newsletter_outbox').get()!.state).toBe('reconcile');
  });
  it('quarantines a crash left in sending before the first provider response', async () => {
    const f = fixture(); f.fail(true); await f.subscribe();
    f.sql.exec("UPDATE newsletter_outbox SET state='sending'");
    f.advance(86_400_001); await f.service.scheduled();
    expect(f.calls).toHaveLength(1);
    expect(f.sql.prepare('SELECT state FROM newsletter_outbox').get()!.state).toBe('reconcile');
  });
  it('rejects forged links, untrusted origins, missing consent and expired confirmation', async () => {
    const f = fixture();
    expect((await f.api('subscribe', { email: 'reader@example.test' })).status).toBe(400);
    expect((await f.api('subscribe', {}, { Origin: 'https://example.test' })).status).toBe(403);
    await f.subscribe();
    const token = f.token('confirm');
    expect((await f.api('confirm', { token: `${token.slice(0, -4)}xxxx` })).status).toBe(400);
    f.advance(172_800_001);
    expect((await f.api('confirm', { token })).status).toBe(400);
  });
  it('limits confirmation abuse and never accepts subscriptions while unconfigured', async () => {
    const f = fixture();
    for (let i = 0; i < 5; i++) expect((await f.subscribe(`reader${i}@example.test`)).status).toBe(202);
    expect((await f.subscribe('sixth@example.test')).status).toBe(429);
    const disabled = createNewsletter(f.env);
    expect(createNewsletter(f.env, { enabled: true }).ready()).toBe(false);
    expect(createNewsletter({ ...f.env, NEWSLETTER_POSTAL_ADDRESS: 'Private test address' }, { enabled: true }).ready()).toBe(true);
    const response = await disabled.api(new Request('https://thejumpuniverse.com/api/newsletter/subscribe', { method: 'POST' }));
    expect(response.status).toBe(503);
  });
  it('suppresses complaints only from an authenticated provider event', async () => {
    const f = fixture(); await f.subscribe(); await f.api('confirm', { token: f.token('confirm') });
    const event = { type: 'email.complained', data: { email_id: 'provider-2' } };
    expect((await f.api('events', event)).status).toBe(401);
    const timestamp = String(Date.UTC(2026, 11, 7, 18) / 1000);
    const raw = JSON.stringify(event);
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('test-webhook-secret'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const signature = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`event-test.${timestamp}.${raw}`)))));
    expect((await f.api('events', event, { 'svix-id': 'event-test', 'svix-timestamp': timestamp, 'svix-signature': `v1,${signature}` })).status).toBe(200);
    expect(f.sql.prepare('SELECT unsubscribed_at FROM newsletter_members').get()!.unsubscribed_at).not.toBeNull();
    await f.service.scheduled(); expect(f.calls).toHaveLength(2);
  });
});

it('only counts predefined reading events in aggregate', async()=>{
  const {env,sql}=fixture();
  const post=(event:string,origin='https://thejumpuniverse.com')=>recordReading(new Request('https://thejumpuniverse.com/api/reading/gravity/'+event,{method:'POST',headers:{Origin:origin}}),env.NEWSLETTER_DB);
  expect((await post('dial','https://example.org')).status).toBe(404);
  expect((await post('unknown')).status).toBe(404);
  expect((await post('dial')).status).toBe(204);
  await post('dial');
  expect(sql.prepare('SELECT article,action,total FROM reading_totals').all()).toEqual([{article:'gravity',action:'dial',total:2}]);
});

import { report } from '../content/report';
import { generateKeyPairSync, sign } from 'node:crypto';
it('protects aggregate reports, rejects expired proof and excludes identities and incomplete days',async()=>{
  const {env,sql}=fixture();
  sql.exec(schema);
  await recordReading(new Request('https://thejumpuniverse.com/api/reading/gravity/dial',{method:'POST',headers:{Origin:'https://thejumpuniverse.com'}}),env.NEWSLETTER_DB);
  sql.exec("INSERT INTO reading_totals VALUES(date('now','-1 day'),'gravity','opened',3); INSERT INTO newsletter_campaigns VALUES('gravity','source',100)");
  const pair=generateKeyPairSync('ed25519');
  const pub=pair.publicKey.export({format:'der',type:'spki'}).toString('base64');
  const query=(time:number,proof=true)=>report(new Request('https://thejumpuniverse.com/api/reading/report',{headers:{'X-Report-Time':String(time),'X-Report-Signature':proof?sign(null,Buffer.from('jump-report-v1:'+time),pair.privateKey).toString('base64'):''}}),env.NEWSLETTER_DB,pub);
  expect((await query(Date.now(),false)).status).toBe(404);
  expect((await query(Date.now()-70000)).status).toBe(404);
  const res=await query(Date.now());
  expect(res.headers.get('Cache-Control')).toContain('no-store');
  const data=await res.json();
  expect(data.events).toEqual([{day:expect.any(String),article:'gravity',action:'opened',total:3}]);
  expect(data.campaigns).toEqual([{slug:'gravity',created_at:100,state:null,total:0}]);
});

it('accepts only defined topic choices and respects privacy signals',async()=>{
  const {env,sql}=fixture();
  const vote=(topic:string,extra={})=>recordReading(new Request('https://thejumpuniverse.com/api/reading/gravity/vote-'+topic,{method:'POST',headers:{Origin:'https://thejumpuniverse.com',...extra}}),env.NEWSLETTER_DB);
  expect((await vote('air',{'Sec-GPC':'1'})).status).toBe(404);
  expect((await vote('unknown')).status).toBe(404);
  expect((await vote('sound')).status).toBe(204);
  expect(sql.prepare('SELECT action,total FROM reading_totals').all()).toEqual([{action:'vote-sound',total:1}]);
});

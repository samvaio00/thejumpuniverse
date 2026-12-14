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
  it('queues a newly added issue exactly once for existing confirmed subscribers',async()=>{
    const f=fixture();
    const publish=()=>f.api('publish',{source:'a'.repeat(40)},{Authorization:'Bearer test-publish'});
    await publish();
    f.sql.exec("DELETE FROM newsletter_campaigns WHERE slug='speed-of-sound'");
    f.advance(1000);
    await f.subscribe();
    await f.api('confirm',{token:f.token('confirm')});
    // The prior release welcomed this reader with the gravity edition.
    f.sql.exec("UPDATE newsletter_outbox SET article_slug='gravity',dedupe_key='article:gravity:' || member_id WHERE kind='welcome'");
    f.advance(1000);
    await publish(); await publish(); await f.service.scheduled(); await f.service.scheduled();
    expect(f.calls).toHaveLength(3);
    expect(f.calls[2].body.text).toContain('/articles/speed-of-sound/');
    expect(f.sql.prepare("SELECT state FROM newsletter_outbox WHERE kind='article'").all()).toEqual([{state:'sent'}]);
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
  expect((await vote('sound')).status).toBe(404);
  expect((await vote('friction')).status).toBe(204);
  expect(sql.prepare('SELECT action,total FROM reading_totals').all()).toEqual([{action:'vote-friction',total:1}]);
});

import {accountApi} from '../account/service';
import {historyKey,changeProgress,stats,dayMs} from '../account/progress';
import {storageKey} from '../gravity/stamps';

function passportFixture(){
 const {sql,env}=fixture();
 const origin='https://thejumpuniverse.com';
 let now=Date.UTC(2026,11,12,5);
 let code='';
 let reject=false;
 const send=async(_:unknown,init:any)=>{
   const message=JSON.parse(init.body);
   expect(message.subject).toContain('Passport');
   expect(message.text).not.toContain('unsubscribe');
   code=message.text.match(/#passport-login=([a-f0-9]{20})/)[1];
   return new Response('{}',{status:reject?500:200});
 };
 const call=(action:string,data:any={},cookie='',from=origin)=>accountApi(new Request(origin+'/api/passport/'+action,{
   method:'POST',headers:{Origin:from,Cookie:cookie,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'},body:JSON.stringify(data)
 }),env,now,send as typeof fetch);
 async function request(email='guest@example.test'){
   const res=await call('request',{email});
   expect(res.status).toBe(200);
   expect(res.headers.get('set-cookie')).toContain('HttpOnly; Secure; SameSite=Lax');
   return {cookie:res.headers.get('set-cookie')!.split(';')[0],code};
 }
 async function login(guest={},email?:string){
   const pending=await request(email);
   const res=await call('verify',{guest,code:pending.code},pending.cookie);
   expect(res.status).toBe(200);
   expect(res.headers.get('Cache-Control')).toContain('no-store');
   return {cookie:res.headers.get('set-cookie')!.split(';')[0],...await res.json(),pending};
 }
 return {sql,call,login,request,tick:(ms:number)=>now+=ms,reject:()=>reject=true};
}
describe('optional Passport accounts',()=>{
 it('imports guest achievements, unions days and preserves existing saves on a second device',async()=>{
   const f=passportFixture();
   const record=(tries:number)=>JSON.stringify({coffee:{g:6.5,tries,value:16.9}});
   const a=await f.login({[storageKey]:record(3),[historyKey]:'20797,20798', 'jump:gravity:bike':'6.50',junk:'ignore'});
   expect(a.progress.junk).toBeUndefined();
   expect((await f.call('verify',{code:a.pending.code},a.pending.cookie)).status).toBe(401);
   f.tick(61000);
   const b=await f.login({[storageKey]:record(1),[historyKey]:'20799','jump:gravity:bike':'9.81'},'Guest@example.test');
   expect(a.account).toBe(b.account);
   expect(b.progress).toEqual({[storageKey]:record(1),[historyKey]:'20797,20798,20799','jump:gravity:bike':'6.50'});
   const write=(user:any,key:string,value:string|null)=>f.call('sync',{account:user.account,edit:{key,value}},user.cookie);
   await Promise.all([write(a,'jump:gravity:shot','8.25'),write(b,'jump:gravity:bike',null)]);
   const refreshed=await (await f.call('session',{},a.cookie)).json();
   expect(refreshed.progress['jump:gravity:shot']).toBe('8.25');
   expect(refreshed.progress['jump:gravity:bike']).toBeUndefined();
   expect(f.sql.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name='newsletter_members'").get()!.n).toBe(0);
   expect(JSON.stringify(f.sql.prepare('SELECT * FROM passport_accounts').all())).not.toContain('example.test');
 });
 it('honors browser binding, wrong attempts, expiry and cooldown',async()=>{
   const f=passportFixture();const a=await f.request();
   expect((await f.call('request',{email:'guest@example.test'})).status).toBe(429);
   expect((await f.call('verify',{code:a.code})).status).toBe(401);
   for(let i=0;i<6;i++)expect((await f.call('verify',{code:'0'.repeat(20)},a.cookie)).status).toBe(401);
   expect((await f.call('verify',{code:a.code},a.cookie)).status).toBe(401);
   f.tick(61000);const b=await f.request();
   f.tick(900001);expect((await f.call('verify',{code:b.code},b.cookie)).status).toBe(401);
 });
 it('revokes sessions, isolates accounts and deletes only Passport data',async()=>{
   const f=passportFixture();const a=await f.login();f.tick(61000);
   const b=await f.login();const other=await f.login({},'other@example.test');
   expect((await f.call('delete',{account:a.account,confirm:true},other.cookie)).status).toBe(401);
   expect((await f.call('delete',{account:a.account,confirm:true},a.cookie,'https://example.org')).status).toBe(403);
   expect((await f.call('delete',{account:a.account},a.cookie)).status).toBe(400);
   await f.call('logout',{account:a.account},a.cookie);
   expect((await (await f.call('session',{},a.cookie)).json()).account).toBeNull();
   expect((await f.call('delete',{account:b.account,confirm:true},b.cookie)).status).toBe(200);
   expect((await (await f.call('session',{},b.cookie)).json()).account).toBeNull();
   expect(f.sql.prepare("SELECT COUNT(*) AS n FROM passport_accounts").get()!.n).toBe(1);
   f.tick(31*dayMs);
   expect((await (await f.call('session',{},other.cookie)).json()).account).toBeNull();
 });
 it('does not report a sent link if email is unavailable',async()=>{
   const f=passportFixture();f.reject();
   expect((await f.call('request',{email:'reader@example.test'})).status).toBe(503);
 });
 it('keeps long streaks across weekly windows, rejects future dates, and respects clear',()=>{
   let values={};
   for(let i=0;i<14;i++)values=changeProgress(values,{key:historyKey,value:String(20794+i)},(20794+i)*dayMs);
   values=changeProgress(values,{key:historyKey,value:'50000'},20807*dayMs);
   expect(stats(values,20808*dayMs)).toMatchObject({current:14,best:14,total:14});
   expect(stats(values,20809*dayMs)).toMatchObject({current:0,best:14});
   expect(changeProgress(values,{key:historyKey,value:null},20809*dayMs)).toEqual({});
 });
});

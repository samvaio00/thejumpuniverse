import { setGlobalProxyFromEnv } from 'node:http';
import { sign } from 'node:crypto';
import { readFile } from 'node:fs/promises';

setGlobalProxyFromEnv();
const key = await readFile('/workspace/shared/jump-report.pem');
const time = String(Date.now());
const signature = sign(null, Buffer.from('jump-report-v1:' + time), key).toString('base64');
const response = await fetch('https://thejumpuniverse.com/api/reading/report', {
  headers: { 'X-Report-Time': time, 'X-Report-Signature': signature },
  redirect: 'error',
  signal: AbortSignal.timeout(15000),
});
if (!response.ok) throw new Error('Private reading report unavailable, HTTP ' + response.status);
const { asOf, events, campaigns } = await response.json();
const end = Date.parse(asOf.slice(0, 10));
const week = (offset) => {
  const date = (days) => new Date(end - days * 86400000).toISOString().slice(0, 10);
  const from = date(offset + 7),
    until = date(offset);
  const totals = {};
  for (const { day, article, action, total } of events) {
    if (day < from || day >= until) continue;
    const group = (totals[article] ??= {});
    group[action] = (group[action] ?? 0) + total;
  }
  return { from, through: date(offset + 1), totals };
};
console.log(JSON.stringify({ asOf, current: week(0), previous: week(7), campaigns }, null, 2));

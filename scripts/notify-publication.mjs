import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const settings = JSON.parse(await readFile('config/newsletter.json', 'utf8'));
if (!settings.enabled) {
  console.log('Newsletter provider activation is pending; no subscribers contacted.');
  process.exit(0);
}
assert.ok(process.env.NEWSLETTER_PUBLISH_TOKEN, 'Missing dedicated publication credential');
assert.match(process.env.GITHUB_SHA ?? '', /^[a-f0-9]{40}$/);
let succeeded = false;
for (let attempt = 0; attempt < 4; attempt++) {
  try {
    const response = await fetch('https://thejumpuniverse.com/api/newsletter/publish', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.NEWSLETTER_PUBLISH_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: process.env.GITHUB_SHA }), signal: AbortSignal.timeout(30_000),
    });
    if (response.status === 202) { succeeded = true; break; }
    console.error(`Publication queue returned HTTP ${response.status}; retrying safely.`);
  } catch { console.error('Publication queue unavailable; retrying safely.'); }
  if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 5000));
}
assert.ok(succeeded, 'Publication queue needs attention. The verified website remains live; rerun this workflow to resume idempotently.');
console.log('Publication queued for confirmed subscribers. Scheduled delivery honors suppression and daily limits.');

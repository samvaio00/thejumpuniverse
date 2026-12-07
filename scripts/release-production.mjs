import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { readFile, mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { releaseTransaction } from './release-transaction.mjs';

const configPath = 'wrangler.production.jsonc';
const config = JSON.parse(await readFile(configPath, 'utf8'));
const target = JSON.parse(await readFile('config/production-target.json', 'utf8'));
const catalog = JSON.parse(await readFile('config/articles.json', 'utf8'));
assert.equal(config.name, 'jump-production');
assert.equal(target.name, config.name);
assert.equal(target.host, 'https://thejumpuniverse.com');
assert.equal(config.workers_dev, false);
assert.equal(config.preview_urls, false);
assert.deepEqual(config.routes, []);
const mode = process.argv[2];
assert.ok(['--dry-run', '--rehearse', '--prepare', '--release'].includes(mode), 'Choose an explicit operation');
const account = process.env.CLOUDFLARE_ACCOUNT_ID;

function wrangler(args, capture = false) {
  return execFileSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', ...args], {
    encoding: 'utf8', stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false' }, timeout: 240_000,
  });
}
function record(message) {
  console.log(message);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, message + '\n');
}
function version() {
  const status = JSON.parse(wrangler(['deployments', 'status', '--config', configPath, '--json'], true));
  assert.equal(status.versions.length, 1);
  assert.equal(status.versions[0].percentage, 100);
  const id = status.versions[0].version_id;
  assert.match(id, /^[a-f0-9-]{36}$/);
  return id;
}
async function verifyWorker() {
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/workers/workers/${target.id}`, {
    headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` }, signal: AbortSignal.timeout(20_000),
  });
  assert.ok(response.ok, `Worker identity check failed: HTTP ${response.status}`);
  const payload = await response.json();
  assert.equal(payload.success, true);
  assert.equal(payload.result.name, target.name);
  assert.equal(payload.result.id, target.id);
  assert.equal(payload.result.subdomain.enabled, false);
  assert.equal(payload.result.subdomain.previews_enabled, false);
  const endpoint = await fetch('https://jump-production.samvaio.workers.dev/', {
    redirect: 'manual', signal: AbortSignal.timeout(20_000),
  });
  assert.equal(endpoint.status, 404, 'Uncontrolled workers.dev URL is enabled');
}
const manifest = execFileSync('python3', ['scripts/check-public-bundle.py'], { encoding: 'utf8' });
const digest = manifest.split('\n')[0].split(' ').at(-1);
assert.match(digest, /^[a-f0-9]{64}$/);

if (mode === '--dry-run') {
  wrangler(['deploy', '--config', configPath, '--dry-run']);
  process.exit(0);
}
assert.match(target.id ?? '', /^[a-f0-9]{32}$/, 'Production Worker ID has not been pinned');
assert.match(account ?? '', /^[a-f0-9]{32}$/);
assert.ok(process.env.CLOUDFLARE_API_TOKEN, 'Missing dedicated production credential');
assert.equal(digest, process.env.PUBLIC_ARTIFACT_SHA256, 'Public artifact differs from the tested build');
assert.match(process.env.GITHUB_SHA ?? '', /^[a-f0-9]{40}$/);
await verifyWorker();
record(`Source SHA: ${process.env.GITHUB_SHA}\nPublic artifact SHA-256: ${digest}\nFixed Worker: ${target.name} (${target.id})`);

if (mode === '--prepare') {
  assert.notEqual(process.env.PRODUCTION_RELEASE_ENABLED, 'true', 'Cannot prepare against active production');
  const previous = version();
  const candidate = await releaseTransaction({
    deploy: async () => {
      wrangler(['deploy', '--config', configPath, '--message', `Initial candidate ${process.env.GITHUB_SHA}`]);
      return version();
    },
    verify: async () => { await verifyWorker(); },
    restore: async () => { wrangler(['rollback', previous, '--config', configPath, '--yes']); },
    verifyRestored: async () => { assert.equal(version(), previous); await verifyWorker(); },
  });
  record(`Initial candidate prepared for domain cutover: ${candidate}\nCutover rollback version: ${previous}`);
  process.exit(0);
}

if (mode === '--rehearse') {
  assert.notEqual(process.env.PRODUCTION_RELEASE_ENABLED, 'true', 'Cannot rehearse against active production');
  const temporary = await mkdtemp(join(tmpdir(), 'jump-production-baseline-'));
  const assets = join(temporary, 'assets');
  await mkdir(assets);
  await writeFile(join(assets, 'index.html'), '<!doctype html><title>Closed production baseline</title>');
  const baselineConfig = join(temporary, 'baseline.json');
  await writeFile(baselineConfig, JSON.stringify({ ...config, assets: { ...config.assets, directory: assets } }));
  let baseline;
  try {
    wrangler(['deploy', '--config', baselineConfig, '--message', 'Closed production bootstrap']);
    baseline = version();
    record(`Baseline version: ${baseline}`);
    await verifyWorker();
    wrangler(['deploy', '--config', configPath, '--message', `Closed candidate ${process.env.GITHUB_SHA}`]);
    record(`Candidate version: ${version()}`);
    await verifyWorker();
  } finally {
    if (baseline) {
      wrangler(['rollback', baseline, '--config', configPath, '--yes', '--message', 'Restore closed production baseline']);
      assert.equal(version(), baseline);
      await verifyWorker();
      record(`Closed rehearsal rollback verified: ${baseline}`);
    }
  }
  process.exit(0);
}

assert.equal(process.env.PRODUCTION_RELEASE_ENABLED, 'true', 'Production activation is incomplete');
const paths = ['/', ...catalog.articles.map(article => `/articles/${article.slug}/`), '/sitemap.xml', '/feed.xml', '/robots.txt', '/__public-release-missing-page__', '/lab/gravity/', '/_headers'];
async function snapshot() {
  return Promise.all(paths.map(async path => {
    const response = await fetch(target.host + path, { redirect: 'manual', signal: AbortSignal.timeout(20_000) });
    const bytes = Buffer.from(await response.arrayBuffer());
    return { path, status: response.status, sha256: createHash('sha256').update(bytes).digest('hex') };
  }));
}
async function retry(check) {
  let last;
  for (let attempt = 0; attempt < 12; attempt++) {
    try { return await check(); } catch (error) { last = error; }
    if (attempt < 11) await new Promise(resolve => setTimeout(resolve, 5_000));
  }
  throw last;
}
const previous = version();
const before = await snapshot();
assert.equal(before[0].status, 200, 'Production homepage is unhealthy before release');
record(`Previous version: ${previous}`);
const deployed = await releaseTransaction({
  deploy: async () => {
    wrangler(['deploy', '--config', configPath, '--message', `Production ${process.env.GITHUB_SHA}`]);
    const id = version();
    assert.notEqual(id, previous, 'Deployment did not create a new version');
    record(`Candidate version: ${id}`);
    return id;
  },
  verify: async id => {
    await verifyWorker();
    assert.equal(version(), id);
    await retry(async () => execFileSync('python3', ['scripts/check-public-bundle.py', '--base', target.host], {
      stdio: 'inherit', timeout: 180_000,
    }));
  },
  restore: async () => {
    wrangler(['rollback', previous, '--config', configPath, '--yes', '--message', 'Restore failed production release']);
  },
  verifyRestored: async () => {
    assert.equal(version(), previous);
    await verifyWorker();
    await retry(async () => assert.deepEqual(await snapshot(), before, 'Previous public content did not return'));
    record(`Rollback verified: ${previous}`);
  },
});
record(`Production verified: ${deployed}`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'published=true\n');

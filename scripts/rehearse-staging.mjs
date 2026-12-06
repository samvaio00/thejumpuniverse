import assert from 'node:assert/strict';
import { appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const worker = 'jump-production-staging';
const workerId = 'b616b1fee67c43d8b9fae4eba4915012';
const configPath = 'wrangler.production-staging.jsonc';
const configuration = JSON.parse(await readFile(configPath, 'utf8'));
assert.equal(configuration.name, worker);
assert.equal(configuration.workers_dev, false);
assert.equal(configuration.preview_urls, false);
assert.deepEqual(configuration.routes, []);
const directory = await mkdtemp(join(tmpdir(), 'jump-staging-'));
const baselineAssets = join(directory, 'baseline');
await mkdir(baselineAssets);
await writeFile(join(baselineAssets, 'index.html'), '<!doctype html><title>Closed staging baseline</title>');
const baselineConfig = join(directory, 'baseline.json');
await writeFile(baselineConfig, JSON.stringify({
  ...configuration, assets: { ...configuration.assets, directory: baselineAssets },
}));

function wrangler(args, capture = false) {
  return execFileSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', ...args], {
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
  });
}

function record(message) {
  console.log(message);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, message + '\n');
  }
}

if (process.argv.includes('--dry-run')) {
  wrangler(['deploy', '--config', baselineConfig, '--dry-run']);
  wrangler(['deploy', '--config', configPath, '--dry-run']);
  console.log('Both closed staging configurations compiled without deployment.');
  process.exit(0);
}

const account = process.env.CLOUDFLARE_ACCOUNT_ID;
assert.match(account ?? '', /^[a-f0-9]{32}$/);
assert.ok(process.env.CLOUDFLARE_API_TOKEN, 'Missing protected staging credential');

async function verifyClosed() {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${account}/workers/workers/${workerId}`,
    { headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` } },
  );
  assert.ok(response.ok, `Worker metadata check failed (HTTP ${response.status})`);
  const payload = await response.json();
  assert.equal(payload.success, true);
  assert.equal(payload.result.id, workerId);
  assert.equal(payload.result.name, worker);
  assert.equal(payload.result.subdomain.enabled, false);
  assert.equal(payload.result.subdomain.previews_enabled, false);
  const endpoint = await fetch('https://jump-production-staging.samvaio.workers.dev/', {
    redirect: 'manual',
    headers: { 'User-Agent': 'TheJumpUniverse-StagingRehearsal/1.0' },
  });
  assert.equal(endpoint.status, 404, 'Staging endpoint must stay disabled');
}

function currentVersion() {
  const status = JSON.parse(wrangler(['deployments', 'status', '--config', configPath, '--json'], true));
  assert.equal(status.versions.length, 1);
  assert.equal(status.versions[0].percentage, 100);
  const id = status.versions[0].version_id;
  assert.match(id, /^[a-f0-9-]{36}$/);
  return id;
}

await verifyClosed();
record(`Staging source SHA: ${process.env.GITHUB_SHA ?? 'local'}`);
let baseline;
try {
  wrangler(['deploy', '--config', baselineConfig, '--message', 'Closed rehearsal baseline']);
  baseline = currentVersion();
  record(`Baseline version: ${baseline}`);
  await verifyClosed();
  wrangler(['deploy', '--config', configPath, '--message', 'Closed public artifact rehearsal']);
  record(`Candidate version: ${currentVersion()}`);
  await verifyClosed();
} finally {
  if (baseline) {
    wrangler(['rollback', baseline, '--config', configPath, '--yes', '--message', 'Restore closed rehearsal baseline']);
    assert.equal(currentVersion(), baseline, 'Rollback did not restore the baseline version');
    await verifyClosed();
    record(`Rollback verified: ${baseline}`);
  }
}

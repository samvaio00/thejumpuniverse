import { build } from 'esbuild';
import { DatabaseSync } from 'node:sqlite';
import { expect } from '@playwright/test';

// Two isolated browsers share a temporary SQLite database. Serve local assets
// under the production origin for Secure cookies. No external calls or email.
export async function checkPassport(browser, base) {
  const { outputFiles } = await build({
    entryPoints: ['src/account/service.ts'],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
  });
  const { accountApi } = await import(
    'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
  );
  const sql = new DatabaseSync(':memory:');
  sql.exec('PRAGMA foreign_keys=ON');
  const env = {
    NEWSLETTER_SIGNING_KEY: 'temporary-only-signing-key-for-this-test',
    RESEND_API_KEY: 'mock',
    NEWSLETTER_DB: {
      prepare(statement) {
        const stmt = sql.prepare(statement);
        let args = [];
        return {
          bind(...params) {
            args = params;
            return this;
          },
          async first() {
            return stmt.get(...args);
          },
          async run() {
            return stmt.run(...args);
          },
        };
      },
    },
  };
  let link = '',
    now = Date.now();
  const origin = 'https://thejumpuniverse.com';
  const browsers = [];
  async function device(width) {
    const context = await browser.newContext({
      viewport: { width, height: 844 },
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    browsers.push(context);
    await context.route('**/*', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname.startsWith('/api/passport/')) {
        const request = new Request(req.url(), {
          method: req.method(),
          headers: await req.allHeaders(),
          body: req.postData(),
        });
        const res = await accountApi(request, env, now, async (_, options) => {
          link = JSON.parse(options.body).text.match(/https:\S+/)[0];
          return Response.json({ id: 'local' });
        });
        const headers = Object.fromEntries(res.headers);
        if (headers['set-cookie']) headers['set-cookie'] = res.headers.getSetCookie().join('\n');
        return route.fulfill({ status: res.status, body: await res.text(), headers });
      }
      if (url.pathname.startsWith('/api/')) return route.fulfill({ json: { enabled: true } });
      const asset = await fetch(base + url.pathname);
      return route.fulfill({
        body: Buffer.from(await asset.arrayBuffer()),
        status: asset.status,
        contentType: asset.headers.get('Content-Type') || 'application/octet-stream',
      });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    await page.goto(origin + '/articles/gravity/#passport');
    return page;
  }
  async function start(page) {
    await page.getByText('Sign in by email', { exact: true }).click();
    await page.getByLabel('Email for your Passport').fill('passport@example.test');
    await page.getByText('Send sign-in link').click();
    await expect(page.getByLabel('One-time code')).toBeVisible();
  }
  async function confirm(page) {
    await page.getByText('Confirm sign-in').click();
    await expect(page.getByText('Signed in', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBeTruthy();
  }
  try {
    const a = await device(390);
    await a.getByRole('button', { name: 'Catch the coffee', exact: true }).click();
    const dialog = a.getByRole('dialog');
    await dialog.getByRole('slider').fill('16.9');
    await dialog.getByText('Pour', { exact: true }).click();
    await expect(dialog.getByText(/Stamp earned/)).toBeVisible();
    await a.keyboard.press('Escape');
    await a.locator('#bike .tools button').last().click();
    await start(a);
    const tab = await a.context().newPage();
    await tab.goto(link);
    await expect(tab.getByLabel('One-time code')).toHaveValue(/[a-f0-9]{20}/);
    expect(tab.url()).toBe(origin + '/articles/gravity/#passport');
    await confirm(tab);
    await expect(a.locator('#passport')).toContainText('Signed in');
    await expect(a.locator('#passport')).toContainText('1 / 3');
    expect(await tab.evaluate(() => localStorage.getItem('jump:passport:gravity:1'))).toBeNull();
    now += 61000;
    const b = await device(1280);
    await start(b);
    await b.getByLabel('One-time code').fill(link.split('=')[1]);
    await confirm(b);
    await expect(b.locator('#passport')).toContainText('1 / 3');
    await expect(b.locator('#bike .tools button').last()).toHaveText('Saved ✓');
    await b.getByText('Clear stamps').click();
    await expect(b.locator('#passport-account')).toContainText('Synced');
    await tab.getByText('Sync now').click();
    await expect(tab.locator('#passport')).toContainText('0 / 3');
    await tab.getByText('Sign out', { exact: true }).click();
    await expect(a.getByText('Sign in by email')).toBeVisible();
    await expect(tab.locator('#bike .tools button').last()).toHaveText('Save');
    await b.getByText('Delete Passport', { exact: true }).click();
    await b.getByText('Delete permanently').click();
    await expect(b.getByText('Passport deleted.')).toBeVisible();
    expect(sql.prepare('SELECT COUNT(*) AS n FROM passport_accounts').get().n).toBe(0);
    console.log(
      'Passport guest transfer, sign-in link, fallback code, two-device sync, sign-out and deletion passed (mock mail).',
    );
  } finally {
    for (const ctx of browsers) await ctx.close();
    sql.close();
  }
}

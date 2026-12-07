import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium, expect } from '@playwright/test';

const root = resolve('dist-public');
const server = createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = resolve(root, '.' + path + (path.endsWith('/') ? 'index.html' : ''));
    assert.ok(file.startsWith(root + sep));
    const bytes = await readFile(file);
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
    response.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
    response.end(bytes);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/html' });
    response.end(await readFile(resolve(root, '404.html')));
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
assert.ok(process.argv.slice(2).every(value => value === '--live'), 'Unsupported browser check destination');
const base = process.argv.includes('--live') ? 'https://thejumpuniverse.com' : `http://127.0.0.1:${server.address().port}`;
let browser;
const catalog = JSON.parse(await readFile(new URL('../config/articles.json', import.meta.url), 'utf8'));
const routes = [{ path: '/', article: catalog.articles.find(article => article.slug === catalog.featured) },
  ...catalog.articles.map(article => ({ path: `/articles/${article.slug}/`, article }))];
try {
  browser = await chromium.launch({ headless: true });
  for (const width of [390, 1280]) {
   for (const { path, article } of routes) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith(base + '/') && response.status() >= 400 && ['image', 'script', 'stylesheet', 'font'].includes(response.request().resourceType())) {
        errors.push(`Failed public resource: ${response.url()} (${response.status()})`);
      }
    });
    await page.goto(base + path);
    assert.equal(await page.locator('h1').count(), 1);
    const slider = page.locator('[data-master-parameter]');
    await slider.waitFor();
    assert.equal(await slider.count(), 1);
    assert.equal(await page.locator('[data-article]').getAttribute('data-article'), article.slug);
    assert.equal(await page.locator('.story-scene').count(), 10);
    assert.deepEqual((await page.locator('.story-scene').evaluateAll(elements => elements.map(element => element.id))).sort(), [...article.sceneIds].sort());
    assert.equal(await page.locator('[data-experiment-view]').count(), 20);
    assert.equal(await page.locator('.scene-nav a').count(), 10);
    assert.equal(await page.locator('.scene-directory').evaluate(element => !!element.closest('details:not([open])')), false);
    assert.equal(await page.getByRole('button', { name: 'Play', exact: true }).count(), 1);
    await slider.focus();
    await page.keyboard.press('End');
    await expect(slider).toHaveValue(String(article.parameter.max));
    await page.keyboard.press('Home');
    await expect(slider).toHaveValue(String(article.parameter.min));
    await page.locator('[data-reset-parameter]').click();
    await expect(slider).toHaveValue(String(article.parameter.normal));
    // A person can read and operate the full-screen view on both viewports.
    const firstViewer = page.locator('.expand-animation').first();
    await firstViewer.scrollIntoViewIfNeeded();
    const expand = page.getByRole('button', { name: /^View full screen:/ }).first();
    await expand.click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    const enlargedSlider = dialog.getByRole('slider');
    await enlargedSlider.focus();
    await page.keyboard.press('End');
    await expect(slider).toHaveValue(String(article.parameter.max));
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(errors, []);
    assert.equal((await page.goto(base + '/lab/gravity/')).status(), 404);
    await page.close();
    console.log(`${path}: all ten scenes visible at ${width}px; reduced motion, shared slider, reset and full-screen controls passed.`);
   }
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

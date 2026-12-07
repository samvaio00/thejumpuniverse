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
try {
  browser = await chromium.launch({ headless: true });
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '/');
    assert.equal(await page.locator('h1').count(), 1);
    await page.goto(base + '/articles/gravity/');
    const slider = page.locator('#article-gravity');
    await slider.waitFor();
    assert.equal(await page.locator('.story-scene').count(), 10);
    assert.equal(await page.locator('.story-scene canvas').count(), 20);
    assert.equal(await page.getByRole('button', { name: 'Play', exact: true }).count(), 1);
    await slider.focus();
    await page.keyboard.press('End');
    await expect(slider).toHaveValue('14.71');
    await page.keyboard.press('Home');
    await expect(slider).toHaveValue('4.9');
    await page.getByRole('button', { name: 'Reset to Earth', exact: true }).click();
    await expect(slider).toHaveValue('9.81');
    assert.match(await page.locator('.master output').innerText(), /1\.00× Earth/);
    // A person can read and operate the full-screen view on both viewports.
    const expand = page.getByRole('button', { name: /^Expand / }).first();
    await expand.click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    const enlargedSlider = dialog.getByRole('slider');
    await enlargedSlider.focus();
    await page.keyboard.press('End');
    await expect(slider).toHaveValue('14.71');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(errors, []);
    assert.equal((await page.request.get(base + '/lab/gravity/')).status(), 404);
    await page.close();
    console.log(`Public browser checks passed at ${width}px, including reduced motion, shared slider, reset and full-screen controls.`);
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

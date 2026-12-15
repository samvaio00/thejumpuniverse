import { checkCalculators } from './check-calculators.mjs';
import { checkPassport } from "./check-passport.mjs";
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
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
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
  await checkCalculators(browser,base);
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
    if (article.slug === 'gravity') {
      const box = await page.locator('#coffee canvas').first().boundingBox();
      assert.ok(box && box.y + box.height <= 844, 'The opening experiment must fit on the first screen');
      assert.equal(await page.locator('.story-scene').first().getAttribute('id'), 'coffee');
    }
    await expect(slider).toBeEnabled();
    if (article.slug === 'speed-of-sound') {
      const cue = page.locator('#sync-cue');
      await expect(cue).toContainText('200 ms late');
      await slider.fill('343.5');
      await expect(cue).toContainText('Within 1 ms');
      await slider.fill('345');
      await expect(cue).toContainText('Try a lower speed');
      await slider.fill('342');
      await expect(cue).toContainText('Within 1 ms');
      await slider.fill('341');
      await expect(cue).toContainText('Try a higher speed');
      const box=await page.locator('#cinema canvas').first().boundingBox();
      assert.ok(box && box.y+box.height<=844);
    }
    await slider.focus();
    await page.keyboard.press('End');
    await expect(slider).toHaveValue(String(article.parameter.max));
    await page.keyboard.press('Home');
    await expect(slider).toHaveValue(String(article.parameter.min));
    await page.locator('[data-reset-parameter]').click();
    await expect(slider).toHaveValue(String(article.parameter.normal));
    if (article.slug === 'speed-of-sound') {
      await expect(page.locator('#sync-cue')).toContainText('Right on cue!');
      await page.locator('#sync-cue a').click();
      assert.equal(new URL(page.url()).hash, '#alley');
    }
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
    if (article.slug === 'gravity' || article.slug === 'speed-of-sound') {
      await expect(dialog.locator('canvas:visible')).toHaveCount(2);
      await dialog.getByRole('button', {name:'Adjusted',exact:true}).click();
      await expect(dialog.locator('canvas:visible')).toHaveCount(1);
      await dialog.getByRole('button', {name:'Compare',exact:true}).click();
      await dialog.getByRole('button', {name:'Previous frame'}).click();
      await expect(dialog.getByRole('button', {name:'Play',exact:true})).toBeVisible();
    }
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    if (article.slug === 'speed-of-sound' && path !== '/' && !process.argv.includes('--live')) {
      // Inspect the actual motion, including both individually zoomed views.
      const sample = page.locator('#cinema canvas').first();
      const pixels=()=>sample.evaluate(canvas=>canvas.toDataURL('image/jpeg',.35));
      const frozen=await pixels();
      await page.waitForTimeout(100);
      assert.equal(frozen===await pixels(),true);
      await page.getByRole('button',{name:'Play',exact:true}).click();
      await expect.poll(async()=>frozen!==await pixels()).toBe(true);
      await page.getByRole('button',{name:'Pause',exact:true}).click();
      if(width===390) {
        await page.setViewportSize({width:844,height:390});
        await firstViewer.click();
        await dialog.getByRole('button',{name:'Usual',exact:true}).click();
        await expect(dialog.locator('canvas:visible')).toHaveCount(1);
        await dialog.getByRole('button',{name:'Replay'}).click();
        await dialog.getByRole('button',{name:'Next frame'}).click();
        await dialog.getByRole('button',{name:'Compare',exact:true}).click();
        assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth && d.scrollHeight<=d.clientHeight+1));
        await page.keyboard.press('Escape');
        await page.setViewportSize({width,height:844});
      }
      await page.goto(base + path + '?c=257.5&notes=1#alley');
      await expect(slider).toHaveValue('257.5');
      await expect(page.locator('#alley details')).toHaveAttribute('open','');
      await page.locator('#alley .tools button').last().click();
      await page.reload();
      await expect(page.locator('#alley .tools button').last()).toHaveText('Unsave');
      await page.locator('[data-reset-parameter]').click();
      await page.locator('#practice input').fill('200');
      await page.locator('#practice button').click();
      await expect(page.locator('#practice [role=status]')).toContainText('In sync');
      const daily=page.locator('#daily p').first();
      const [,d,t]=(await daily.innerText()).match(/cross (\d+) m in (\d+) ms/);
      await slider.fill(String(Math.round(2000*d/t)/2));
      await page.locator('#daily button').first().click();
      await expect(page.locator('#daily [role=status]')).toContainText('Solved today');
      await page.locator('#daily button').last().click();
      const articleData=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
      assert.equal(articleData.hasPart.length,10);
      for(const part of articleData.hasPart) await expect(page.locator(new URL(part.url).hash+' p')).toHaveText(part.text);
    }
    if (article.slug === 'gravity' && path !== '/') {
      await page.goto(base + '/articles/gravity/?g=14.71&notes=1#coffee');
      await expect(slider).toHaveValue('14.71');
      await expect(page.locator('#coffee details')).toHaveAttribute('open','');
      await expect(page.locator('#coffee .insight')).toContainText('2.52 cm short');
      await page.locator('#coffee .tools button').last().click();
      await expect(page.locator('.recap')).toContainText('14.71 m/s²');
      await page.locator('#coffee .tools button').last().click();
      if (!process.argv.includes('--live')) {
        for (const key of ['Home','End']) {
          await slider.press(key);
          for (const id of article.sceneIds) {
            const scene = page.locator('#'+id);
            await scene.evaluate(el=>el.scrollIntoView());
            await expect.poll(()=>scene.locator('canvas').evaluateAll(canvases=>canvases.every(c=>{
              const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
              return pixels.some((v,i)=>i%4===3 && v>0);
            }))).toBe(true);
          }
        }
      }
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(errors, []);
    assert.equal((await page.goto(base + '/lab/gravity/')).status(), 404);
    await page.close();
    console.log(`${path}: all ten scenes visible at ${width}px; reduced motion, shared slider, reset and full-screen controls passed.`);
   }
  }
  if (!process.argv.includes('--live')) {
    const articlePage=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
    await articlePage.goto(base+'/articles/gravity/');
    const entries=articlePage.locator('.quick-answers .entry');
    await expect(entries).toHaveCount(10);
    const data=JSON.parse(await articlePage.locator('script[type="application/ld+json"]').textContent());
    assert.equal(data.hasPart.length,10);
    assert.equal(data.url,'https://thejumpuniverse.com/articles/gravity/');
    for(const part of data.hasPart){
      const entry=articlePage.locator(new URL(part.url).hash);
      await expect(entry.locator('h3')).toHaveText(part.name);
      await expect(entry.locator('p')).toHaveText(part.text);
      await expect(entry.locator('.links a').last()).toHaveAttribute('href',part.citation);
    }
    await articlePage.locator('#answer-door .links a').first().click();
    await expect(articlePage.locator('[data-master-parameter]')).toHaveValue('7.87');
    await expect(articlePage.locator('#door details')).toHaveAttribute('open','');
    await articlePage.close();
    const staticPage=await browser.newPage({javaScriptEnabled:false});
    await staticPage.goto(base+'/articles/gravity/');
    // Early clicks before hydration must never disappear into a static control.
    await expect(staticPage.locator('[data-master-parameter]')).toBeDisabled();
    await expect(staticPage.locator('.try-it').first()).toBeDisabled();
    for (const selector of ['.poll button', '#passport button', '.challenge button']) {
      await expect(staticPage.locator(selector).first()).toBeDisabled();
    }
    await expect(staticPage.locator('img.still')).toHaveCount(20);
    await expect(staticPage.locator('.master')).toBeHidden();
    await staticPage.close();
    // Check all three practice modes, with an immediate result for reduced motion.
    const hands=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
    // Fix the puzzle so neither endpoint solves it, even during a midnight CI run.
    await hands.clock.setFixedTime(new Date('2026-12-12T12:00:00Z'));
    await hands.goto(base+'/articles/gravity/');
    await hands.locator('.poll button').first().click();
    await expect(hands.locator('.poll [role=status]')).toContainText('Voting opens on the live site');
    await hands.getByRole('button',{name:'Catch the coffee',exact:true}).click();
    const round=hands.getByRole('dialog');
    await round.getByRole('button',{name:'Pour',exact:true}).click();
    await expect(round.getByRole('status')).toContainText('Missed');
    await round.getByRole('slider').fill('16.9');
    await round.getByRole('button',{name:'Pour',exact:true}).click();
    await expect(round.getByRole('status')).toContainText('Dead center');
    await round.getByText('Try basketball',{exact:false}).click();
    await round.getByRole('slider').fill('5.74');
    await round.getByRole('button',{name:'Shoot',exact:true}).click();
    await expect(round.getByRole('status')).toContainText('On target');
    await round.getByText('Try long jump',{exact:false}).click();
    const jump = round.getByRole('button',{name:'Jump',exact:true});
    await jump.click();
    await expect(round.getByRole('status')).toContainText('past the mark');
    await round.getByRole('slider').fill('3.26');
    await jump.click();
    await expect(round.getByRole('status')).toContainText('On the mark');
    const earned = hands.waitForEvent('download');
    await round.getByText('Download card',{exact:false}).click();
    assert.equal((await earned).suggestedFilename(),'jump-jump.png');
    await hands.keyboard.press('Escape');
    const passport=hands.locator('#passport');
    await expect(passport).toContainText('3 / 3');
    await hands.reload();
    await expect(passport).toContainText('3 / 3');
    await hands.getByText('Classroom worksheet').click();
    await expect(passport.locator('.worksheet article')).toHaveCount(3);
    await hands.getByText('Surprise me').click();
    assert.ok(catalog.articles.find(a=>a.slug==='gravity').sceneIds.includes(new URL(hands.url()).hash.slice(1)));
    await hands.getByText('Clear stamps').click();
    await expect(passport).toContainText('0 / 3');
    await hands.getByText('Past the line',{exact:true}).click();
    await hands.getByText('Next prediction').click();
    await expect(hands.getByText('About 1.41× as long')).toBeVisible();
    await expect(round).toHaveCount(0);
    const today = Math.floor(await hands.evaluate(() => Date.now()) / 86400000);
    await hands.evaluate(day => localStorage.setItem('jump:daily:gravity',String(day)),today);
    await hands.reload();
    await expect(hands.locator('#daily .week')).toContainText('1 of 7');
    const dial = hands.locator('[data-master-parameter]');
    for (const value of ['4.9', '14.71']) {
      await dial.fill(value);
      await hands.getByText('Show a matching setting').click();
      await expect(hands.locator('#daily [role=status]')).toContainText('Solved today');
    }
    hands.once('dialog', dialog => dialog.accept());
    await hands.getByText('Clear challenge history').click();
    await expect(hands.locator('#daily .week')).toContainText('0 of 7');
    await hands.close();
    console.log('Practice, static comparisons and ten cited gravity answers verified.');
    // Check the smallest touch layout with both animation tracks and individual zoom.
    const phone = await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    await phone.goto(base+'/articles/gravity/');
    await phone.locator('#coffee .expand-animation').first().tap();
    const viewer=phone.getByRole('dialog');
    await viewer.waitFor();
    for(const mode of ['Compare','Adjusted']){
      await viewer.getByRole('button',{name:mode,exact:true}).tap();
      await expect.poll(()=>viewer.evaluate(el=>el.scrollHeight-el.clientHeight)).toBe(0);
    }
    await phone.close();
    await checkPassport(browser,base);
    // Exercise the visitor flow without sending real mail or exposing a key.
    for (const width of [390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      const requests = [];
      await page.route('https://thejumpuniverse.com/api/newsletter/**', async route => {
        if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type' } });
        const path = new URL(route.request().url()).pathname;
        let body = { enabled: true };
        if (route.request().method() === 'POST') {
          const data = route.request().postDataJSON(); requests.push({ path, data });
          body = path.endsWith('/subscribe') ? { pending: true } : path.endsWith('/confirm') ? { confirmed: true } : { unsubscribed: true, deleted: data.delete === true };
        }
        await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) });
      });
      await page.goto(base + '/');
      const form = page.locator('[data-newsletter-form]');
      await expect(form).toBeVisible();
      await form.getByLabel('Email address').fill('reader@example.test');
      await form.getByRole('checkbox').check();
      await form.getByRole('button').click();
      await expect(form.getByRole('status')).toContainText('Check your inbox');
      assert.deepEqual(requests[0].data, { email: 'reader@example.test', consent: true, website: '' });
      await page.goto(base + '/newsletter/confirm/#token=test-capability');
      assert.equal(new URL(page.url()).hash, '');
      assert.equal(requests.length, 1, 'Opening a link must not auto-confirm');
      await page.getByRole('button', { name: 'Confirm my subscription' }).click();
      await expect(page.getByRole('status')).toContainText('You’re confirmed');
      await page.goto(base + '/newsletter/unsubscribe/#token=test-capability');
      await page.getByRole('button', { name: 'Unsubscribe me', exact: true }).click();
      await expect(page.getByRole('status')).toContainText('You’re unsubscribed');
      page.once('dialog', prompt => prompt.accept());
      await page.getByRole('button', { name: 'Unsubscribe and delete my data' }).click();
      await expect(page.getByRole('status')).toContainText('deleted');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.close();
      console.log(`Newsletter visitor flow at ${width}px: explicit confirmation, unsubscribe, deletion and token cleanup passed (mock provider).`);
    }
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}

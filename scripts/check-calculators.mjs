import {checkRoutines} from './check-routines.mjs'
import { expect } from '@playwright/test';
import assert from 'node:assert/strict';
export async function checkCalculators(browser, base) {
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (link) => {
            window.copied = link;
          },
        },
      }),
    );
    for (const [slug, answer] of [
      ['wavelength', '0.77955 m'],
      ['free-fall', '1.4278 s'],
      ['speed-of-sound', '343 m/s'],
    ]) {
      const url = base + '/calculators/' + slug + '/';
      await page.goto(url);
      const fields = page.locator('.controls input'),
        result = page.locator('.result strong');
      await expect(fields.first()).toBeEnabled();
      await expect(result).toHaveText(answer);
      const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
      assert.equal(schema['@type'], 'WebApplication');
      assert.equal(schema.url, 'https://thejumpuniverse.com/calculators/' + slug + '/');
      await page.getByText('Pin for comparison').click();
      if (slug === 'wavelength') {
        await page.getByText('Find frequency').click();
        await fields.first().fill('1');
        await expect(result).toHaveText('343 Hz');
      } else if (slug === 'free-fall') {
        await page.getByText('Moon', { exact: true }).click();
        await page.getByText('Feet', { exact: true }).click();
        await expect(result).toHaveText('3.5136 s');
      } else {
        await page.getByText('°F / feet').click();
        await expect(fields.first()).toHaveValue('68');
        await fields.first().fill('32');
        await expect(result).toContainText('331');
      }
      const changed = await result.innerText();
      await expect(page.locator('aside')).toContainText(answer);
      await page.getByRole('slider').press('End');
      await expect(page.getByRole('slider')).toHaveValue('100');
      await page.getByText('Copy result link').click();
      const link = await page.evaluate(() => window.copied);
      assert.ok(link.startsWith(url + '#'));
      await page.goto('about:blank');
      await page.goto(link);
      await expect(result).toHaveText(changed);
      await fields.last().fill('0');
      await expect(page.getByRole('alert')).toBeVisible();
      await expect(result).toHaveCount(0);
      await page.getByText('Reset calculator').click();
      await expect(result).toHaveText(answer);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await checkRoutines(page,base)
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      'Calculator results, comparisons, shared inputs, graphs, metadata and validation passed at ' +
        width +
        'px.',
    );
  }
}

import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 844 },
    reducedMotion: 'reduce',
  });
  await page.goto('http://127.0.0.1:3142/articles/gravity/');
  await page.addStyleTag({ content: `
    .master { display: none !important }
    .story-scene .paired { width: 864px; gap: 0 !important }
    .paired figcaption, .paired .result { display: none }
    .paired figure { display: block !important }
    .stage { border-radius: 0 !important }
  ` });
  const scenes = page.locator('.story-scene');
  await expect(scenes).toHaveCount(10);
  for (const scene of await scenes.all()) {
    const id = await scene.getAttribute('id');
    await scene.evaluate(element => element.scrollIntoView());
    await expect.poll(() => scene.locator('canvas').evaluateAll(pair =>
      pair.length === 2 && pair.every(canvas =>
        canvas.width === 432 && canvas.toDataURL().length > 6000)
    )).toBe(true);
    await scene.locator('.paired').screenshot({
      path: `public/gravity/${id}-pair.jpg`, type: 'jpeg', quality: 82,
    });
  }
} finally {
  await browser.close();
}

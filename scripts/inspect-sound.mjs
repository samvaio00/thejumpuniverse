// Review sheets live only in the supplied scratch directory.
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const dest = process.argv[2];
assert(dest);
const bundle = await build({
  stdin: {
    contents:
      "import {paint} from './src/sound/paint'; import {scenes} from './src/sound/model'; Object.assign(window,{paint,scenes})",
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  for (const speed of [171.5, 257.5, 343, 514.5]) {
    const img = await page.evaluate((speed) => {
      const board = document.createElement('canvas'),
        c = board.getContext('2d');
      const frame = document.createElement('canvas');
      frame.width = 432;
      frame.height = 244;
      board.width = 1080;
      board.height = 1040;
      scenes.forEach((s, i) => {
        for (const adjusted of [false, true]) {
          const seen = new Set();
          for (const [j, time] of [0.18, 0.46, 0.73].entries()) {
            paint(frame, s, speed, adjusted, time);
            seen.add(frame.toDataURL('image/jpeg', 0.5));
            c.drawImage(frame, 360 * j + Number(adjusted) * 179, i * 104, 178, 101);
          }
          if (seen.size < 2) throw Error(s.id + ' static at ' + speed);
        }
      });
      return board.toDataURL('image/jpeg', 0.92);
    }, speed);
    await writeFile(dest + '/review-' + speed + '.jpg', Buffer.from(img.split(',')[1], 'base64'));
  }
} finally {
  await browser.close();
}

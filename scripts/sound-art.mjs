import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { writeFile } from 'node:fs/promises';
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
  const p = await browser.newPage();
  await p.addScriptTag({ content: bundle.outputFiles[0].text });
  const art = await p.evaluate(() => {
    const images = {},
      canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d');
    const frame = document.createElement('canvas');
    frame.width = 1200;
    frame.height = 680;
    for (const [i, s] of scenes.entries()) {
      canvas.width = 1600;
      canvas.height = 452;
      for (const a of [0, 1]) {
        paint(frame, s, 171.5, !!a, [0.45, 0.43, 0.37, 0.48, 0.42, 0.32, 0.41, 0.76, 0.35, 0.35][i]);
        ctx.drawImage(frame, 800 * a, 0, 800, 452);
      }
      images[s.id + '.jpg'] = canvas.toDataURL('image/jpeg', 0.91);
      if (!i) {
        const pair = document.createElement('canvas');
        pair.width = 1600;
        pair.height = 452;
        pair.getContext('2d').drawImage(canvas, 0, 0);
        canvas.width = 1200;
        canvas.height = 630;
        ctx.fillStyle = '#102f30';
        ctx.fillRect(0, 0, 1200, 630);
        ctx.fillStyle = '#ffcd70';
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText('THE JUMP UNIVERSE     /     SOUND AT HALF SPEED', 42, 58);
        ctx.fillStyle = '#fff5d9';
        ctx.font = '68px Georgia,serif';
        ctx.fillText('The day the punch line arrived late', 40, 148);
        ctx.drawImage(pair, 0, 195, 1200, 339);
        ctx.fillStyle = '#102f30';
        ctx.fillRect(598, 195, 4, 339);
        ctx.fillStyle = '#fff5d9';
        ctx.font = 'bold 26px sans-serif';
        ctx.fillText('Usual cue    ·    200 ms late', 44, 593);
        ctx.fillText('Adjusted cue    ·    On time', 645, 593);
        images['festival.png'] = canvas.toDataURL();
      }
    }
    return images;
  });
  for (const [path, data] of Object.entries(art))
    await writeFile('public/sound/' + path, Buffer.from(data.split(',')[1], 'base64'));
} finally {
  await browser.close();
}

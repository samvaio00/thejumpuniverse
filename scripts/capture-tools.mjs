import { chromium } from '@playwright/test';
const b = await chromium.launch();
try {
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
  for (const [slug, title, tag] of [
    ['relativity', 'Whose clock runs faster?', 'Motion, gravity and time'],
    ['pace', 'Find your running pace', 'Plan a run or a walk'],
    ['metronome', 'Find your rhythm', 'Tap tempo and practice'],
  ]) {
    await p.goto('http://127.0.0.1:3188/calculators/' + slug + '/');
    await p.waitForSelector('.lab');
    await p.evaluate(
      ({ slug, title, tag }) => {
        const visual = document.querySelector(slug === 'relativity' ? '.lab svg' : '.route').cloneNode(true);
        const mast = document.createElement('p'),
          heading = document.createElement('h1');
        mast.textContent = 'THE JUMP UNIVERSE     /     ' + tag.toUpperCase();
        heading.textContent = title;
        document.body.replaceChildren(mast, heading, visual);
        document.body.classList.add("lab");
        document.body.style =
          'text-align:center;margin:0 auto;padding:10px;background:#faf7ef;width:1200px;max-width:none';
        mast.style = 'color:#993d21;font: bold 24px system-ui;letter-spacing:1px';
        heading.style = 'font-size:72px;margin-bottom:24px';
        visual.style =
          'width:940px;margin:auto;background:#153e38;color:#fff6cc;border-radius:16px;overflow:hidden;';
        if (slug !== 'relativity') {
          visual.querySelectorAll('button,[role=status]').forEach((n) => n.remove());
          visual.style.padding = '24px';
          visual.style.fontSize = '28px';
          visual.querySelector('h2').style = 'font:64px Georgia;color:#ffd684';
          visual.querySelectorAll('p').forEach((n) => (n.style.margin = '6px'));
          if (slug === 'metronome') visual.querySelector('.dots span').classList.add('hit');
        }
      },
      { slug, title, tag },
    );
    await p.screenshot({ path: 'public/tools/' + slug + '.png' });
  }
} finally {
  await b.close();
}

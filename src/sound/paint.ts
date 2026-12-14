import { drawJo, drawMaya, contactShadow, fillPath, clamp01, easeSmooth } from '../gravity/drawing';
import { type Scene } from './model';
type C = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const pi = Math.PI,
  tau = 2 * pi,
  ink = '#112f37',
  gold = '#ffce59',
  ivory = '#fff2d6',
  mint = '#82eed4',
  red = '#e45936';
const skies: Record<string, string[]> = {
  cinema: ['#202440', '#aa6270', '#ffb65c'],
  alley: ['#478fa1', '#fbe3b4', '#fabb77'],
  parade: ['#4aa7b1', '#fee7b8', '#f4cb82'],
  tram: ['#c16452', '#ffb362', '#ffdc9f'],
  flags: ['#286180', '#58bcae', '#fbdea0'],
  organ: ['#542843', '#de7450', '#fbe08f'],
  studio: ['#204444', '#95ceb7', '#fed393'],
  booth: ['#20183d', '#95506b', '#f89655'],
  boat: ['#486e89', '#f4a983', '#ffedbd'],
  ferry: ['#14304a', '#98507b', '#ff9155'],
};
function tools(c: C) {
  function gradient(x: number, y: number, w: number, h: number, ...colors: string[]) {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function rect(x: number, y: number, w: number, h: number, p: Paint, r = 0) {
    c.fillStyle = p;
    if (!r) c.fillRect(x, y, w, h);
    else {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fill();
    }
  }
  function oval(x: number, y: number, w: number, h: number, p: Paint) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, tau);
    c.fillStyle = p;
    c.fill();
  }
  function line(x: number, y: number, a: number, b: number, p: Paint, w = 2) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.lineWidth = w;
    c.strokeStyle = p;
    c.stroke();
  }
  function halo(x: number, y: number, r: number) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, '#ffe794a6');
    g.addColorStop(1, '#ffc26700');
    oval(x, y, r, r, g);
  }
  function local(x: number, y: number, f: () => void, angle = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    f();
    c.restore();
  }
  function plot(x: number, y: number, w: number, fn: (v: number) => number, p: Paint, width = 4) {
    c.beginPath();
    for (let i = 0; i <= w; i += 2) c.lineTo(x + i, y + fn(i / w));
    c.strokeStyle = p;
    c.lineWidth = width;
    c.stroke();
  }
  return { gradient, rect, oval, line, halo, local, plot };
}
const backgrounds = new Map<string, HTMLCanvasElement>();
function backdrop(id: string) {
  let cache = backgrounds.get(id);
  if (cache) return cache;
  cache = document.createElement('canvas');
  cache.width = 1200;
  cache.height = 680;
  const c = cache.getContext('2d')!;
  c.scale(2, 2);
  const { gradient: g, rect: r, oval: o, line: l, halo, plot } = tools(c);
  const sea = id === 'boat' || id === 'ferry',
    night = ['cinema', 'booth', 'ferry'].includes(id),
    room = ['organ', 'studio', 'booth'].includes(id);
  const seed = Object.keys(skies).indexOf(id) + 1;
  const noise = (i: number) => Math.abs(Math.sin(72.57 * i + seed) * 3759) % 1;
  r(0, 0, 600, 340, g(0, 0, 0, 210, ...skies[id]));
  const sun = id === 'cinema' ? 393 : 320 + 115 * Math.sin(seed * 3);
  halo(sun, night ? 70 : 100, 107);
  o(sun, night ? 70 : 100, night ? 26 : 42, night ? 26 : 42, ivory);
  for (let i = 0; i < 46; i++) {
    const x = noise(i) * 600,
      y = 15 + noise(i + 41) * 126;
    if (night) o(x, y, 1, 1, '#ffedba99');
    else o(x, y, 14 + noise(i + 34) * 56, 1 + noise(i) * 3, '#fff0cb35');
  }
  for (let i = 0; i < 3; i++)
    fillPath(
      c,
      'M0 220V' + (140 + i * 19) + ' Q 90 ' + (55 + i * 47) + ' 230 176 T 600 ' + (100 + i * 35) + ' V240H0Z',
      i === 0 ? '#8c5d6960' : i === 1 ? '#37576c55' : '#27595b90',
    );
  for (let i = 0; i < 24; i++) {
    const x = i * 27 - 15,
      h = noise(i + 53) * 61 + 24,
      y = 211 - h;
    r(x, y, 29, h, night ? '#293749' : i % 3 ? '#8e6558' : '#b47351');
    r(x, y, 9, h, night ? '#524051' : '#eaac70');
    r(x - 2, y - 3, 32, 4, ink);
    if (i % 4 === 1) {
      l(x + 6, y, x + 6, y - 23, ink, 2);
      l(x + 1, y - 20, x + 13, y - 20, ink);
    }
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 2; k++)
        r(x + 12 + 7 * k, y + 5 + j * 14, 4, 7, noise(i + j * k + 7) > 0.57 ? '#ffcf77' : '#1e4448');
  }
  r(
    0,
    207,
    600,
    133,
    g(
      0,
      207,
      0,
      140,
      sea ? '#459590' : night ? '#8e5652' : '#f1be7c',
      sea ? '#10384a' : night ? '#212634' : '#925447',
    ),
  );
  if (sea) {
    for (let i = 0; i < 210; i++) {
      const x = noise(i) * 600,
        y = 210 + noise(i * 8) * 130;
      l(
        x,
        y,
        x + 25 * noise(i + 21),
        y,
        Math.abs(x - sun) < 36 ? '#ffcb80bd' : '#95efda63',
        1 + noise(i + 2) * 2,
      );
    }
    for (const x of [10, 44, 76]) {
      r(x, 171, 15, 133, ink, 3);
      r(x, 173, 6, 123, '#875041');
      r(x, 180, 15, 12, '#e0af74');
    }
    r(0, 195, 105, 22, ink);
    r(0, 195, 105, 4, gold);
  } else {
    for (let x = -600; x < 1200; x += 108) l(300 + (x - 300) * 0.1, 208, x, 340, '#442c372e');
    for (let y = 209; y < 340; y += (y - 190) * 0.34) l(0, y, 600, y, '#442c3745');
  }
  if (room) {
    for (let i = 0; i < 10; i++) {
      const x = i * 64 - 20;
      r(x, 0, 40, 238, g(x, 0, 40, 0, '#754536', '#bc754a', '#402f32', '#1c2e35'));
      r(x - 5, 213, 50, 26, ink, 4);
      r(x - 4, 216, 48, 4, '#df945d');
    }
    r(0, 0, 600, 244, '#160f22aa');
    r(0, 242, 600, 10, '#412b29');
    for (let x = 3; x < 600; x += 33) r(x, 0, 6, 66 + 50 * Math.cos(x * 0.02), '#e193556e', 3);
  } else if (!sea) {
    for (const x of [5, 580, 557, 36]) {
      const h = 100 + noise(x) * 100;
      r(x, 212 - h / 2, 9, h / 2, ink);
      for (let i = 0; i < 28; i++)
        o(
          x + noise(i + x) * 61 - 30,
          212 - h * 0.7 + noise(i + 25) * h * 0.45,
          15,
          18,
          i % 4 ? '#183f3d' : '#2d6050',
        );
    }
  }
  if (['cinema', 'parade', 'flags', 'booth'].includes(id)) {
    const sag = (v: number) => 42 * Math.sin(pi * v);
    plot(0, 0, 600, sag, ink, 2);
    for (let x = 20; x < 600; x += 36) {
      const y = sag(x / 600);
      l(x, y, x, y + 9, ink);
      if (night) {
        halo(x, y + 10, 19);
        o(x, y + 10, 4, 6, ivory);
      } else
        fillPath(c, 'M' + (x - 12) + ' ' + y + 'l24 1 -14 24z', [red, ivory, ink, gold][((x - 20) / 36) % 4]);
    }
  }
  if (id === 'alley') {
    for (let i = 0; i < 18; i++)
      for (let j = 0; j < 4; j++) {
        const x = 500 + j * 36 + (i % 2 ? 0 : 18),
          y = i * 17;
        r(x, y, 35, 16, g(x, y, 12, 18, '#d68b5c', '#853f32'), 2);
      }
    r(500, 0, 19, 305, g(500, 0, 20, 0, '#f3c889', '#b9603e', '#663739'));
  }
  if (id === 'tram') {
    l(0, 54, 600, 54, ink);
    l(0, 61, 600, 61, ink, 1);
    r(0, 279, 600, 8, ink);
    r(0, 279, 600, 2, ivory);
  }
  // Fine tooth on the painted scenery, fixed across frames.
  for (let i = 0; i < 14000; i++)
    r(noise(i) * 600, noise(i + 23) * 340, 1.1, 1.1, i % 2 ? '#ffffff12' : '#180d2012');
  backgrounds.set(id, cache);
  return cache;
}
export function paint(canvas: HTMLCanvasElement, s: Scene, c: number, adapted: boolean, phase: number) {
  const ctx = canvas.getContext('2d')!,
    { gradient: g, rect: r, line: l, oval: o, halo, local, plot } = tools(ctx);
  ctx.setTransform(canvas.width / 600, 0, 0, canvas.height / 340, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const { id } = s,
    { u, y } = s.run(c, adapted),
    t = phase * s.seconds;
  ctx.drawImage(backdrop(id), 0, 0, 600, 340);
  function pulse(x: number, z: number, d: number, reverse = false, color = gold) {
    if (d < 0 || d > 650) return;
    const angle = reverse ? pi : 0;
    ctx.beginPath();
    ctx.arc(x, z, d, angle - 0.53, angle + 0.53);
    ctx.strokeStyle = '#132e3990';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = color;
    ctx.stroke();
    o(x + (reverse ? -d : d), z, 5, 5, ivory);
  }
  function hits(dt: number) {
    return dt < 0 ? 0 : Math.exp(-dt * 10);
  }
  function speaker(x: number, z: number, v = 0) {
    contactShadow(ctx, x, z + 45, 42, 8, 0.5);
    r(x - 28, z - 37, 55, 80, g(x - 25, z, 55, 0, '#ab6239', '#40242b'), 6);
    r(x - 21, z - 36, 48, 77, ink, 5);
    for (const j of [-24, 10]) {
      const rad = j < 0 ? 8 : 21;
      o(x + 3, z + j, rad, rad, gold);
      o(x + 3, z + j, rad - 2, rad - 2, g(x, z + j - rad, 9, rad * 2, '#0a1620', '#708077', '#25323b'));
      o(x + 3 + v * 2, z + j, rad * 0.4, rad * 0.4, ink);
    }
  }
  if (id === 'cinema') {
    const arrival = 0.4 + y / 1000,
      hit = hits(t - arrival);
    contactShadow(ctx, 133, 258, 120, 9, 0.4);
    for (const x of [56, 206]) r(x, 171, 9, 89, ink);
    r(24, 66, 215, 144, ink, 7);
    r(31, 73, 201, 130, g(0, 70, 180, 140, '#fffad7', t < 0.4 ? '#efa05f' : '#83c1ae'), 3);
    local(64, 125, () => {
      r(0, 0, 130, 62, ink, 4);
      r(9, 29, 112, 2, ivory);
      r(9, 46, 112, 2, ivory);
      r(71, 29, 2, 30, ivory);
      for (const sign of [1, -1])
        local(
          0,
          0,
          () => {
            r(0, 0, 130, 15, ink, 2);
            for (let i = 8; i < 124; i += 26) fillPath(ctx, 'M' + i + ' 1h14l-8 13h-14z', ivory);
          },
          sign === 1 ? 0 : -0.34 * (1 - easeSmooth((t - 0.31) / 0.09)) - 0.115,
        );
      o(7, 6, 4, 4, gold);
    });
    speaker(213, 223, hits(t - 0.4 + u / 1000));
    drawJo(ctx, 509, 293, {
      scale: 1.61,
      facing: -1,
      lean: -0.08 + 0.14 * hit,
      mood: hit > 0.2 ? (Math.abs(y) < 1 ? 'happy' : 'surprised') : 'neutral',
      armTarget: [-17 - hit * 8, -61 - 30 * hit],
    });
    for (let i = 0; i < 10; i++) {
      const x = i * 68 - 4,
        z =
          293 +
          10 * Math.sin(i * 2) +
          7 * hits(t - (0.4 - u / 1000 + ((Math.max(0, x - 240) / 268) * 68.6) / c));
      o(x, z, 20, 22, ink);
      r(x - 29, z + 20, 58, 50, '#512634', 11);
      r(x - 26, z + 22, 52, 6, '#b4563f', 3);
    }
    l(240, 139, 240, 216, ink, 3);
    o(240, 139, 6, 6, gold);
    l(240, 139, 509, 139, '#ffe6b46b');
    if (t >= 0.4 && t < 0.45) {
      halo(123, 129, 92);
      l(241, 130, 490, 130, ivory, 3);
    }
    if (t <= arrival) pulse(240, 139, ((t - 0.4 + u / 1000) * c * 269) / 68.6);
    if (hit) halo(509, 139, hit * 62);
    // Both clocks span the same 800 milliseconds.
    r(136, 304, 328, 25, ink, 12);
    l(150, 316, 450, 316, '#82a69a');
    l(300, 305, 300, 327, ivory, 4);
    o(150 + 375 * arrival, 316, 7, 7, gold);
    l(150 + 300 * phase, 309, 150 + 300 * phase, 323, mint, 3);
  } else if (id === 'alley') {
    const d = Math.min(2, (c * t) / 34.3),
      angle = -1.2 + (2.4 * Math.min(1, (t * c) / 68.6) * y) / 75;
    drawMaya(ctx, 52, 286, { scale: 1.4, armMode: 'watch', mood: d === 2 ? 'surprised' : 'neutral' });
    r(76, 135, 36, 152, ink, 6);
    r(84, 140, 32, 30, gold, 4);
    local(
      274,
      253,
      () => {
        o(0, 0, 74, 74, ink);
        o(0, 0, 65, 65, ivory);
        for (let i = 0; i <= 15; i++) local(0, 0, () => l(0, -56, 0, -48, ink), -1.2 + i * 0.16);
        local(0, 0, () => l(0, 0, 0, -47, red, 5), angle);
        o(0, 0, 8, 8, ink);
      },
      0,
    );
    if (d < 1) pulse(116, 155, d * 384);
    else if (d < 2) pulse(500, 155, (d - 1) * 384, true, mint);
    halo(500, 155, 50 * hits(t - 34.3 / c));
    halo(116, 155, 40 * hits(t - 68.6 / c));
  } else if (id === 'parade') {
    const period = 60 / u;
    for (const x of [96, 504])
      local(x, 228, () => {
        const v = (t / period) % 1,
          up = Math.sin(pi * v) ** 2;
        if (x > 300) ctx.scale(-1, 1);
        drawJo(ctx, -37, 57, { scale: 1.34, lean: 0.05 * up, armTarget: [26, -60 - up * 18] });
        r(-29, -94, 28, 16, red, 4);
        r(-34, -81, 38, 5, gold);
        r(-28, -13, 56, 51, g(-28, 0, 56, 0, '#762a20', red, '#91322b'));
        o(0, 38, 28, 6, gold);
        for (let i = -25; i < 28; i += 17) {
          l(i, -11, i + 8, 34, ivory);
          l(i + 8, 34, i + 15, -11, ivory);
        }
        o(0, -13, 29, 8, gold);
        o(0, -13, 26, 6, ivory);
        l(-12, -23 - up * 24, 10, -18 - up * 45, ink, 4);
        o(10, -18 - up * 45, 6, 6, red);
      });
    for (let i = 0; i <= t / period; i++) {
      const dt = t - i * period;
      if (dt <= 171.5 / c) pulse(96, 215, (dt * c * 408) / 171.5);
      halo(504, 215, 55 * hits(dt - 171.5 / c));
    }
  } else if (id === 'tram') {
    const x = 175 + 140 * t;
    local(x, 253, () => {
      l(-90, -139, -57, -192, ink, 4);
      l(-60, -192, -29, -139, ink, 4);
      for (const a of [-123, -41]) {
        o(a, 9, 18, 18, ink);
        o(a, 9, 10, 10, '#ac8760');
        local(a, 9, () => l(-8, 0, 8, 0, ink, 3), t * 8);
      }
      r(-169, -145, 165, 153, g(-165, 0, 160, 0, '#7f2927', red, '#fb995b'), 12);
      r(-174, -149, 173, 11, ink, 5);
      r(-169, -67, 165, 14, ivory);
      r(-169, -14, 165, 5, gold);
      for (let i = -160; i < -15; i += 39) {
        r(i, -126, 31, 52, ink, 4);
        r(i + 3, -122, 25, 44, g(i, -124, 18, 40, '#a9cbbe', '#2b5f66'), 2);
        o(i + 15, -93, 7, 9, ink);
        o(i + 15, -80, 11, 6, ink);
      }
      o(-5, -35, 8, 10, ivory);
      halo(-4, -35, 42);
      fillPath(ctx, 'M-19 -142L0 -151V-126L-19 -135Z', gold);
    });
    drawMaya(ctx, 525, 277, {
      scale: 1.4,
      facing: -1,
      armMode: 'watch',
      mood: t > 50 / c ? 'surprised' : 'neutral',
    });
    for (let j = 0; j <= (u * t) / 16; j++) {
      const e = (j * 16) / u,
        d = 7 * c * (t - e),
        start = 175 + 140 * e;
      if (start + d <= 525) pulse(start, 115, d);
      halo(525, 115, 30 * hits(6 * (t - e - (525 - start) / (7 * c))));
    }
  } else if (id === 'flags') {
    for (const x of [64, 536]) {
      l(x, 61, x, 290, ink, 7);
      o(x, 60, 7, 7, gold);
    }
    l(64, 85, 536, 85, ink, 3);
    for (let j = 0; j <= 4; j++) {
      const x = 64 + j * 118;
      l(x, 100, x, 221, '#fff1cdab');
      fillPath(ctx, 'M' + (x - 14) + ' 84h28l-14 25z', j % 2 ? gold : red);
    }
    r(64, 111, 472, 115, '#0c303fd6');
    speaker(35, 170);
    l(64, 169, 536, 169, '#ead8a27a');
    plot(64, 169, 472, (v) => -43 * Math.cos(tau * ((4 * v) / y - u * t)), gold, 5);
    for (let j = -6; j <= 9; j++) {
      const x = 64 + 118 * (j + u * t) * y;
      if (x >= 64 && x <= 536) o(x, 126, 6, 6, ivory);
    }
    for (let i = 0; i <= 40; i++) l(64 + i * 11.8, 230, 64 + i * 11.8, i % 10 ? 237 : 249, ink, 2);
  } else if (id === 'organ') {
    const w = 6 * u;
    for (let j = 0; j < 12; j++) {
      const x = j * 53,
        h = 122 + Math.sin(j + 1) * 53;
      r(x, 278 - h, 41, h, g(x, 0, 41, 0, '#493530', '#bc7543', '#ffd98b', '#7a4c35', '#261f28'), 3);
      o(x + 21, 278 - h, 20, 6, ink);
    }
    contactShadow(ctx, 269, 274, 231, 12, 0.58);
    const brass = g(0, 106, 0, 118, '#8b5226', '#ffdc8d', '#fff8d6', '#b06528', '#5f3c2e', '#d98c41');
    for (const x of [64, 64 + w]) {
      r(x - 8, 215, 16, 58, ink);
      r(x - 19, 264, 38, 10, gold, 3);
    }
    r(64, 106, w, 118, brass);
    r(64, 119, w, 92, ink);
    for (const x of [64, 64 + w]) {
      r(x - 7, 99, 14, 131, brass, 5);
      o(x, 165, 5, 48, '#432820');
    }
    l(64, 165, 64 + w, 165, '#f1cf7d65');
    plot(64, 165, w, (v) => -39 * Math.sin(pi * v) * Math.cos(tau * y * t), gold);
    for (let j = 0; j <= w; j += 12) l(64 + j, 216, 64 + j, 221, ink, 1);
  } else if (id === 'studio') {
    r(50, 56, 486, 160, '#11313fda', 7);
    for (let i = 0; i < 16; i++) {
      r(11, 12 + i * 18, 39, 17, '#be6149', 3);
      r(12, 13 + i * 18, 36, 3, '#f1b271');
    }
    const pattern = (v: number) => Math.cos((tau * 171.5 * 2 * v) / c);
    for (const sign of [-1, 1]) plot(50, 136, 480, (v) => sign * 61 * pattern(v), '#fff7d458', 2);
    l(50, 136, 530, 136, '#ffffff6e');
    plot(50, 136, 480, (v) => 61 * pattern(v) * Math.cos(tau * 171.5 * t), gold);
    const x = 50 + 2.4 * u;
    contactShadow(ctx, x, 281, 53, 7);
    r(x - 5, 162, 10, 119, g(x - 5, 0, 10, 0, ink, ivory, ink));
    o(x, 281, 41, 7, ink);
    r(x - 17, 129, 34, 59, g(x - 17, 0, 34, 0, '#484853', ivory, '#95816b'), 17);
    for (let j = 0; j < 6; j++) l(x - 13, 141 + j * 6, x + 13, 141 + j * 6, ink, 3);
    o(x, 180, 4, 4, Math.abs(y) < 0.01 ? mint : red);
  } else if (id === 'booth') {
    for (const x of [56, 544]) {
      r(x - 4, 165, 8, 111, ink);
      speaker(x, 135);
    }
    r(95, 62, 410, 168, '#112536ec', 12);
    const a = (v: number) => Math.cos(tau * 343 * (t - 0.5 / c - v * 0.006)),
      b = (v: number) => Math.cos(tau * 343 * (t - u / 1000 - v * 0.006));
    for (const z of [93, 142, 195]) l(103, z, 497, z, '#fff3cc55');
    plot(104, 93, 392, (v) => 17 * a(v), gold);
    plot(104, 142, 392, (v) => 17 * b(v), mint);
    plot(104, 195, 392, (v) => 15 * (a(v) + b(v)), ivory);
    contactShadow(ctx, 300, 311, 71, 9);
    for (const x of [-1, 1]) l(300 + x * 26, 256, 300 + x * 36, 309, '#cf9552', 8);
    o(300, 257, 56, 14, '#82282c');
    o(300, 251, 56, 13, red);
    halo(300, 247, 23 * Math.abs(a(0) + b(0)));
  } else if (id === 'boat') {
    const x = 500 - 35 * t * u,
      light = Math.abs(Math.cos(pi * y * t));
    speaker(77, 150);
    halo(80, 153, 32);
    local(x, 216, () => {
      drawJo(ctx, 0, 2, { scale: 1.08, facing: -1, lean: 0.1 * Math.sin(tau * t), armTarget: [-22, -62] });
      l(-18, -63, 25 + 31 * Math.sin(tau * t), 32, '#8c4c29', 8);
      fillPath(ctx, 'M-87 -18H66L49 15H-48Q-75 11 -87 -18', g(0, -22, 0, 39, ivory, red, '#5d282b'));
      l(-80, -9, 60, -9, ink, 4);
      l(23, -18, 23, -76, ink, 5);
      o(23, -80, 11, 11, light > 0.6 ? ivory : '#904f38');
      halo(23, -80, light * 66);
      for (let j = 0; j < 4; j++) l(50 + j * 14, 16 + j * 4, 77 + 13 * j, 16 + j * 4, '#cae3d6b5');
    });
    r(55, 259, 490, 61, '#0d2639d9', 8);
    plot(65, 305, 470, (v) => -34 * Math.abs(Math.cos(pi * y * v * 2)), mint);
    o(65 + 470 * phase, 305 - 34 * light, 6, 6, gold);
  } else {
    const x = 94 + 2.55 * (u + 10 * t),
      dt = t - y / 1000;
    drawJo(ctx, 61, 196, { scale: 1.12, armTarget: [29, -79 + 5 * Math.sin(18 * t)] });
    fillPath(ctx, 'M84 116Q95 84 104 116Z', gold);
    local(x, 211, () => {
      fillPath(ctx, 'M-45 -27H82L58 11H-32Z', g(0, -30, 0, 48, red, '#b23229', ink));
      r(-41, -80, 98, 54, ivory, 3);
      r(-45, -87, 107, 8, red);
      for (let i = -34; i < 44; i += 22) r(i, -71, 16, 25, ink, 2);
      r(-11, -128, 21, 41, ink);
      r(-11, -128, 21, 12, red);
      l(-35, -5, 61, -5, ivory, 4);
      halo(0, -96, 62 * hits(dt));
      for (let j = 0; j < 5; j++) l(-44 - j * 18, 12 + j * 4, -16 - j * 17, 12 + j * 4, '#ffe09a77');
    });
    if (dt <= 0) pulse(94, 115, 2.55 * t * c);
  }
  // Elapsed time ribbon. Numbers stay in HTML at narrow sizes.
  r(0, 334, 600, 6, ink);
  r(0, 334, 600 * phase, 6, gold);
}

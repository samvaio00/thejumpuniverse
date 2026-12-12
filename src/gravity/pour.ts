import type { Trial } from './scenes';
import { contactShadow, strokePath, type Pair } from './drawing';

// One orthographic camera. t = 0 at the spout, the counter is 56 mm below the rim.
export function pourState(trial: Trial, t: number) {
  const g = 0.44 / trial.duration ** 2;
  const caught = Math.abs(trial.measure) <= 2.2;
  const contact = caught ? trial.duration : Math.sqrt((2 * 0.276) / g);
  const center = trial.sample(trial.duration).x - trial.measure / 100;
  const point = (s: number): Pair => [139 + 840 * 0.65 * s, 32 + 420 * g * s ** 2];
  return { center: 139 + center * 840, point, caught, contact, age: t - contact, g };
}

export function drawCoffee(c: CanvasRenderingContext2D, trial: Trial, seconds: number) {
  const { center: x, point, contact, caught, age, g } = pourState(trial, seconds);
  const rim = 216.8,
    table = 263.84;
  const [hit] = point(contact);
  const gradient = (a: number, b: number, d: number, e: number, colors: string[]) => {
    const shade = c.createLinearGradient(a, b, d, e);
    colors.forEach((v, i) => shade.addColorStop(i / (colors.length - 1), v));
    return shade;
  };
  const ellipse = (u: number, v: number, w: number, h: number, color: string | CanvasGradient) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(u, v, w, h, 0, 0, Math.PI * 2);
    c.fill();
  };
  const path = (d: string, color: string | CanvasGradient) => {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  };
  c.save();
  // Backlit walnut ledge, long angled window shadows and reflected light.
  c.fillStyle = gradient(0, 240, 0, 300, ['#fff1cc', '#d8a371', '#f2c893', '#b47548']);
  c.fillRect(0, 240, 480, 60);
  path('M0 240H188L109 300H0Z M355 240H394L315 300H275Z', '#542b2652');
  for (let i = 0; i < 49; i++) {
    const y = 241 + i * 1.23,
      u = (i * 133) % 480;
    strokePath(
      c,
      [
        [u, y],
        [u + 50 + Math.sin(i) * 58, y + 0.5],
      ],
      i % 2 ? '#73331928' : '#fff2be45',
      0.65,
    );
  }
  // Enamel urn, stepped brass tap and knurled stop.
  contactShadow(c, 41, 270, 99, 12, 0.64);
  const brass = ['#684021', '#ffdb92', '#fff4c0', '#bc7228', '#542b17', '#cf914d'];
  const enamel = gradient(0, 0, 95, 0, ['#152e2d', '#26534d', '#407971', '#193d39', '#0d2122', '#3e5b50']);
  path('M0 -5H94V239Q94 263 73 264H0Z', enamel);
  path('M24 0H39L35 220H24Z', '#effbcf22');
  for (const y of [6, 227, 235]) {
    c.fillStyle = gradient(0, y, 0, y + 6, brass);
    c.fillRect(0, y, 97, 6);
  }
  c.fillStyle = gradient(0, 23, 0, 41, brass);
  c.fillRect(89, 23, 47, 18);
  for (const [u, w, h] of [
    [88, 13, 34],
    [105, 5, 23],
    [128, 11, 22],
  ]) {
    c.fillStyle = gradient(0, 32 - h / 2, 0, 32 + h / 2, brass);
    c.fillRect(u, 32 - h / 2, w, h);
  }
  c.fillStyle = gradient(109, 0, 126, 0, brass);
  c.fillRect(109, 0, 17, 29);
  ellipse(139, 32, 2.3, 8, '#55250f');
  contactShadow(c, x - 10, table, 44, 6, 0.61);
  path(`M${x - 15} 264l-68 24 35 2 63-26Z`, '#421d164a');
  // The cup has a 44 mm opening. Keep the handle away from the falling jet.
  c.save();
  c.translate(x, rim);
  c.scale(trial.measure < 0 ? 1 : -1, 1);
  const handle = new Path2D('M16 10C48 -3 43 32 13 34');
  c.strokeStyle = '#896b51';
  c.lineWidth = 7;
  c.stroke(handle);
  c.translate(0, -1);
  c.strokeStyle = '#fff1d3';
  c.lineWidth = 5;
  c.stroke(handle);
  c.restore();
  ellipse(x, rim, 21, 4.5, '#fff6dc');
  ellipse(x, rim, 18.48, 3.4, gradient(x - 19, 0, x + 19, 0, ['#644835', '#ba8d68', '#674332']));
  if (age >= 0) {
    const spread = 1 - Math.exp(-age * 10);
    if (!caught) {
      ellipse(hit, table, 32 * spread, 4 * spread, '#5a220de6');
      ellipse(hit + 3, table - 1, 18 * spread, 1.3 * spread, '#c77335');
    } else ellipse(x, rim, 17 * spread, 2.5 * spread, '#61250e');
  }
  // Constant flux, tapering with increasing vertical velocity.
  const front = Math.min(seconds, contact);
  // Draw each layer in full before adding the highlight to avoid seams.
  for (const [scale, color, offset] of [
    [1, '#421506', 0],
    [0.66, '#a84612', 0],
    [0.18, '#ffc469', 1],
  ] as const) {
    c.save();
    c.translate(offset, -offset);
    for (let i = 0; i < 72; i++) {
      const t = (front * i) / 72;
      const width = 10 * Math.sqrt(0.65 / Math.hypot(0.65, t * g));
      if (offset) c.globalAlpha = 0.47 + 0.4 * Math.sin(133 * (seconds - t) + Math.sin(t * 92));
      strokePath(c, [point(t), point((front * (i + 1)) / 72)], color, width * scale);
    }
    c.restore();
  }
  if (age >= 0) {
    // Secondary spray is illustrative. No droplets or puddle before impact.
    for (let i = 0; i < 26; i++) {
      const a = age - (i % 13) * 0.013;
      if (a < 0) continue;
      const t = a % 0.18,
        speed = 0.24 + (i % 7) * 0.052;
      const y = (caught ? rim : table) + 840 * (0.5 * g * t * t - speed * t);
      if (y > (caught ? rim : table)) continue;
      ellipse(
        hit + 840 * t * Math.sin(7 * i) * (caught ? 0.16 : 0.32),
        y,
        1.15,
        1.6,
        i % 3 ? '#662106' : '#eca74e',
      );
    }
  }
  c.save();
  c.translate(x, rim);
  const body = 'M-21 0 Q0 8 21 0 L17 39 Q16 48 10 47 H-10 Q-17 47 -18 38Z';
  path(body, gradient(-21, 0, 21, 0, ['#a27353', '#e4bf91', '#fff3d8', '#fffce6', '#edd7b9', '#b98c6a']));
  c.clip(new Path2D(body));
  for (let i = 0; i < 85; i++) ellipse(20 * Math.sin(i * 12.47), (i * 13) % 47, 0.48, 0.45, '#723b2255');
  path('M-22 30Q0 35 22 30V50H-22Z', '#114e49e8');
  path('M-22 26Q0 31 22 26V28Q0 33 -22 28Z', '#b76a31');
  c.restore();
  if (age > 0 && caught)
    for (let i = 0; i < 3; i++) {
      const w = 7 * Math.sin(seconds * 12 + i * 2);
      const vapor = new Path2D(`M${x + 7 * i - 7} 214q${w} -11 0 -23t${-w} -24`);
      c.lineWidth = 2;
      c.strokeStyle = 'rgba(255,253,228,.46)';
      c.stroke(vapor);
    }
  c.restore();
}

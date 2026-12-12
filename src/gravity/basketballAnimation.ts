import { court } from '../science/basketball';
import { badge, contactShadow, glowRibbon, palette, type Pair } from './drawing';
import type { Trial } from './scenes';

export const shotPreparation = 0.85;
export const shotReaction = 1.65;

const ink = '#1e3530';
const skin = '#b76b48';
const lightSkin = '#d89568';
const shirt = '#d96636';

function ease(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

function stroke(c: CanvasRenderingContext2D, points: number[][], color: string, width: number) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
}

function shape(c: CanvasRenderingContext2D, path: Path2D, color: string | CanvasGradient) {
  c.fillStyle = color;
  c.fill(path);
}

function drawBall(c: CanvasRenderingContext2D, x: number, y: number, rotation: number, alpha = 1, radius = 7.5) {
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);

  // 3D spherical radial gradient matching warm golden sunlight
  const g = c.createRadialGradient(-2.4, -2.6, 1, 0, 0, radius);
  g.addColorStop(0, '#f7b261');
  g.addColorStop(0.55, '#d97631');
  g.addColorStop(1, '#8c3518');

  c.beginPath();
  c.arc(0, 0, radius, 0, Math.PI * 2);
  c.fillStyle = g;
  c.fill();

  c.save();
  c.clip();
  c.rotate(rotation);
  // Seam lines
  stroke(
    c,
    [
      [-radius, 0],
      [radius, 0],
    ],
    'rgba(54, 24, 12, 0.72)',
    1,
  );
  c.beginPath();
  c.ellipse(0, 0, radius * 0.46, radius, 0, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(54, 24, 12, 0.72)';
  c.lineWidth = 1;
  c.stroke();
  c.restore();

  // Warm sunlit rim glint
  c.fillStyle = 'rgba(255, 244, 214, 0.45)';
  c.beginPath();
  c.ellipse(-2.3, -2.7, 2.2, 1.3, -0.5, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

// The wrist and the ball share a pose until the instant of release. Feet
// stay planted through the gather. Only the subsequent flight is measured.
export function shotPose(seconds: number, trial: Trial) {
  const t = seconds / shotPreparation;
  const dip = ease(t / 0.32) * (1 - ease((t - 0.32) / 0.51));
  const lift = ease((t - 0.29) / 0.71);
  const snap = ease((seconds - shotPreparation) / 0.14);
  const reaction = ease((seconds - shotPreparation - trial.duration) / 0.48);
  const push = trial.sample(0.01).x / 0.01;
  const crouch = (3 + push) * dip + 2 * (1 - lift) + reaction * 1.6;
  const handX = 90 + 6 * (1 - lift) - 10 * Math.sin(lift * Math.PI);
  const handY = 268 - 51 * court.releaseHeight + 42 * (1 - lift) + crouch;
  return { lift, crouch, snap, reaction, handX, handY };
}

function sam(c: CanvasRenderingContext2D, pose: ReturnType<typeof shotPose>, miss: number) {
  const { crouch, lift, snap, reaction } = pose;
  c.save();
  c.translate(0, crouch);
  const knee = 1.18 * crouch;
  stroke(
    c,
    [
      [62, 234],
      [62 + knee, 247],
      [52, 264 - crouch],
    ],
    '#784127',
    9,
  );
  stroke(
    c,
    [
      [74, 234],
      [83 + knee, 248],
      [83, 264 - crouch],
    ],
    skin,
    9,
  );
  stroke(
    c,
    [
      [78, 237],
      [86 + knee, 248],
      [85, 256 - crouch],
    ],
    lightSkin,
    2.3,
  );
  for (const x of [52, 83]) {
    c.save();
    c.translate(x, 268 - crouch);
    stroke(
      c,
      [
        [0, -10],
        [0, -3],
      ],
      '#fff4ce',
      7,
    );
    stroke(
      c,
      [
        [-3, -8],
        [3, -8],
      ],
      '#a44824',
      1.3,
    );
    shape(c, new Path2D('M-5 -5 Q0 -4 4 -7 L9 -3 Q16 -3 16 1 H-6Z'), '#153d37');
    stroke(
      c,
      [
        [-5, 1],
        [13, 1],
        [16, 0],
      ],
      '#fff9de',
      2,
    );
    stroke(
      c,
      [
        [4, -4],
        [8, -3],
      ],
      '#ffad68',
      1.5,
    );
    c.restore();
  }

  // Shorts
  shape(c, new Path2D('M54 224 Q68 221 82 224 L84 243 70 244 67 235 64 244 51 242Z'), '#214842');
  stroke(
    c,
    [
      [76, 228],
      [78, 240],
    ],
    '#86ae92',
    2,
  );

  // Shaded jersey #7
  const gJersey = c.createLinearGradient(52, 200, 80, 226);
  gJersey.addColorStop(0, '#b54c28');
  gJersey.addColorStop(0.65, shirt);
  gJersey.addColorStop(1, '#ee8a58');
  shape(c, new Path2D('M60 200 Q71 196 80 204 L78 226 Q65 230 52 225 L55 211Z'), gJersey);
  stroke(
    c,
    [
      [62, 202],
      [69, 206],
      [75, 201],
    ],
    '#f0bd7a',
    2,
  );
  c.fillStyle = '#faf0c8';
  c.font = 'bold 10px Georgia, serif';
  c.fillText('7', 65, 219);

  // Head tracks the ball upward after release
  c.save();
  c.translate(69, 191);
  c.scale(0.79, 0.79);
  c.rotate(-0.29 * lift + 0.21 * reaction);
  const gFace = c.createRadialGradient(4, -2, 1, 0, 0, 14);
  gFace.addColorStop(0, lightSkin);
  gFace.addColorStop(1, skin);
  shape(c, new Path2D('M-8 -7 Q2 -15 9 -6 L10 0 14 4 9 6 Q8 15 0 13 L-6 8Z'), gFace);
  shape(
    c,
    new Path2D('M-9 -5 Q-14 -12 -8 -17 Q-6 -21 -1 -18 Q3 -23 7 -18 Q13 -19 13 -13 Q11 -6 5 -7 L-1 -8 -4 0 -8 0Z'),
    '#23342b',
  );
  c.fillStyle = ink;
  c.beginPath();
  c.ellipse(8, 0, 1.15, 1.5 + reaction * 0.9, 0, 0, Math.PI * 2);
  c.fill();
  stroke(
    c,
    [
      [4, -5 - reaction * 2.2],
      [9.5, -5],
    ],
    ink,
    1.25,
  );
  if (Math.abs(miss) > 0.05) {
    c.beginPath();
    c.ellipse(5.2, 8, 1.5 + reaction, 1.1 + reaction * 1.6, 0, 0, Math.PI * 2);
    c.fill();
  } else {
    stroke(
      c,
      [
        [2, 7],
        [5.2, 9.4 + reaction],
        [8.5, 7],
      ],
      ink,
      1.2,
    );
  }
  c.restore();

  // Follow-through and an independently timed guide hand.
  const wristX = pose.handX - 4 + snap * 8 - reaction * 6;
  const wristY = pose.handY + 6 - crouch + reaction * 25;
  const dx = wristX - 76,
    dy = wristY - 204;
  const d = Math.hypot(dx, dy);
  const bend = Math.sqrt(Math.max(0, 21 ** 2 - (d / 2) ** 2));
  const elbow: Pair = [76 + dx / 2 - (dy / d) * bend, 204 + dy / 2 + (dx / d) * bend];
  const guide: Pair = [pose.handX - 9 + snap * 7, pose.handY + 2 - crouch + snap * 12 + reaction * 21];
  stroke(c, [[60, 204], [70, 219 - lift * 29], guide], '#874929', 5.5);
  stroke(c, [[76, 204], elbow, [wristX, wristY]], '#753c23', 8);
  stroke(
    c,
    [
      [77, 203],
      [elbow[0] + 1, elbow[1] - 1],
      [wristX, wristY - 1],
    ],
    lightSkin,
    5.5,
  );
  for (let i = 0; i < 3; i++)
    stroke(
      c,
      [
        [wristX, wristY - 1],
        [wristX + 4 + i, wristY - 1 + i],
        [wristX + 7 + i, wristY - 4 + i + snap * 8],
      ],
      skin,
      1.4,
    );
  c.restore();
}

export function paintBasketball(c: CanvasRenderingContext2D, trial: Trial, seconds: number, earthTrial?: Trial) {
  const flightTime = Math.max(0, seconds - shotPreparation);
  const pose = shotPose(seconds, trial);
  const finish = ease((flightTime - trial.duration) / 0.42);
  const map = (x: number, y: number): Pair => [90 + x * 51, 268 - y * 51];
  const rim = map(court.rimDistance, court.rimHeight);
  const made = Math.abs(trial.measure) < 0.005;
  c.lineCap = 'round';

  // Court paint, soft reflected sunlight and the free throw circle.
  c.save();
  const floor = c.createLinearGradient(0, 248, 0, 300);
  floor.addColorStop(0, '#22504915');
  floor.addColorStop(1, '#1b4943e8');
  c.fillStyle = floor;
  c.fillRect(0, 248, 480, 52);
  c.strokeStyle = '#fbefd280';
  c.lineWidth = 1.4;
  c.beginPath();
  c.ellipse(69, 269, 59, 18, 0, 0, Math.PI * 2);
  c.stroke();
  stroke(
    c,
    [
      [70, 251],
      [356, 251],
      [409, 291],
      [70, 287],
    ],
    '#fff0c669',
    1.4,
  );
  const sun = c.createRadialGradient(409, 35, 1, 409, 35, 146);
  sun.addColorStop(0, '#ffd98d73');
  sun.addColorStop(1, '#ffd98d00');
  c.fillStyle = sun;
  c.fillRect(250, 0, 230, 190);
  c.restore();
  // Long court shadow along the light direction.
  c.save();
  c.translate(67, 271);
  c.transform(0.96, 0, 0.54, 0.14, 0, 0);
  c.translate(-67, -271);
  c.globalAlpha = 0.24;
  sam(c, pose, trial.measure);
  c.restore();
  // Ground contact shadows for Sam and stanchion
  contactShadow(c, 70, 273, 36, 5, 0.34);
  contactShadow(c, 341, 272, 18, 4, 0.3);

  // Shaded steel stanchion pole & arm
  const gPole = c.createLinearGradient(337, 0, 345, 0);
  gPole.addColorStop(0, '#172b27');
  gPole.addColorStop(0.5, '#34544c');
  gPole.addColorStop(1, '#172b27');
  c.strokeStyle = gPole;
  c.lineWidth = 7.5;
  c.beginPath();
  c.moveTo(341, 270);
  c.lineTo(341, rim[1] - 46);
  c.lineTo(314, rim[1] - 46);
  c.stroke();

  // Glass-effect backboard with sunlit glare
  c.save();
  c.fillStyle = 'rgba(235, 240, 224, 0.92)';
  c.fillRect(308, rim[1] - 58, 7, 62);
  c.fillStyle = 'rgba(255, 255, 255, 0.55)';
  c.fillRect(309, rim[1] - 56, 2, 58);
  stroke(
    c,
    [
      [309, rim[1] - 18],
      [309, rim[1] - 2],
    ],
    '#c9532b',
    2.4,
  );
  c.restore();

  // A fixed net. The model stops at the hoop plane before any collision.

  for (let i = -12; i <= 12; i += 4) {
    for (const dir of [-1, 1]) {
      const knot: Pair[] = [];
      for (let row = 0; row <= 5; row++) {
        const x = (i + (row % 2) * dir * 2) * (1 - row * 0.075);
        knot.push([rim[0] + x, rim[1] + row * 4]);
      }
      stroke(c, knot, '#fff5dcb0', 0.85);
    }
  }
  // Metallic rim with specular top highlight
  stroke(
    c,
    [
      [rim[0] - 15, rim[1]],
      [rim[0] + 15, rim[1]],
    ],
    '#b94924',
    3.6,
  );
  stroke(
    c,
    [
      [rim[0] - 13, rim[1] - 1],
      [rim[0] + 13, rim[1] - 1],
    ],
    '#f59c6c',
    1.1,
  );

  // Subtle dashed Earth reference arc
  if (earthTrial) {
    c.save();
    c.setLineDash([5, 5]);
    const earthPoints: Pair[] = Array.from({ length: 42 }, (_, i) => {
      const ep = earthTrial.sample((earthTrial.duration * i) / 41);
      return map(ep.x, ep.y);
    });
    stroke(c, earthPoints, 'rgba(255, 244, 214, 0.48)', 1.8);
    c.restore();
  }

  // Progressive luminous trajectory ribbon + stroboscopic translucent ghost balls!
  const end = Math.min(flightTime, trial.duration);
  if (seconds >= shotPreparation && end > 0.005) {
    const points: Pair[] = Array.from({ length: 48 }, (_, i) => {
      const pt = trial.sample((end * i) / 47);
      return map(pt.x, pt.y);
    });
    glowRibbon(
      c,
      points,
      made ? '#fff1b8' : '#ffd08a',
      made ? 'rgba(255, 236, 160, 0.32)' : 'rgba(240, 142, 74, 0.28)',
      2.4,
    );
    // Stroboscopic ghost balls at equal 0.16s intervals show hangtime & speed!
    for (let t = 0.16; t < end - 0.05; t += 0.16) {
      const m = trial.sample(t);
      const [mx, my] = map(m.x, m.y);
      const fade = 0.16 + 0.2 * (t / Math.max(0.01, trial.duration));
      drawBall(c, mx, my, t * 8, fade, 5.5);
    }
  }

  sam(c, pose, trial.measure);

  // Active 3D basketball + altitude-responsive ground shadow
  const p = trial.sample(Math.min(flightTime, trial.duration));
  const position: Pair = seconds < shotPreparation ? [pose.handX, pose.handY] : map(p.x, p.y);
  if (seconds >= shotPreparation) {
    const altFrac = Math.min(1, Math.max(0, p.y / 5.5));
    contactShadow(c, position[0], 271, 12 * (1 - altFrac * 0.5), 3, 0.28 * (1 - altFrac * 0.55));
  }
  drawBall(c, position[0], position[1], Math.min(flightTime, trial.duration) * 8.5);

  // Stop at the measured plane. No model of a bounce or net contact.
  if (finish > 0.02) {
    if (!made) {
      c.save();
      c.globalAlpha = finish;
      const bx = rim[0] + 24;
      c.setLineDash([4, 3]);
      stroke(
        c,
        [
          [bx, rim[1]],
          [bx, position[1]],
        ],
        palette.goldBright,
        2,
      );
      c.setLineDash([]);
      stroke(
        c,
        [
          [bx - 5, rim[1]],
          [bx + 5, rim[1]],
        ],
        palette.goldBright,
        2,
      );
      stroke(
        c,
        [
          [bx - 5, position[1]],
          [bx + 5, position[1]],
        ],
        palette.goldBright,
        2,
      );
      const tag = `${trial.measure > 0 ? '+' : ''}${trial.measure.toFixed(2)} m`;
      const ty = Math.min(266, Math.max(24, (rim[1] + position[1]) / 2));
      badge(c, tag, bx + 32, ty);
      c.restore();
    }
  }
}

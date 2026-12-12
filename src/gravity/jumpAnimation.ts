import { badge, contactShadow, fillPath, glowRibbon, palette, strokePath, type Pair } from './drawing';
import { board, hipHeight, jumpPose, scale } from './longJump';
import type { Trial } from './scenes';

type Canvas = CanvasRenderingContext2D;
type Pose = ReturnType<typeof jumpPose>;
const ground = 256;
const dark = '#192f2d';
const ivory = '#fff1cf';

function athlete(c: Canvas, p: Pose, hit: boolean) {
  const { load, reach, absorb, tuck, lean, settle } = p;
  const line = (points: Pair[], color: string, width: number) => strokePath(c, points, color, width);
  c.save();
  c.translate(p.x, p.y);
  function leg(front: boolean) {
    // Fold two fixed-length segments toward the knee. Both soles stay on
    // the track during loading and compression.
    const dx = (front ? -10 : 11) + (front ? 39 : 24) * tuck;
    const dy = Math.min(72 - (front ? 24 : 37) * tuck, ground - p.y - 8);
    const d = Math.hypot(dx, dy);
    const bend = Math.sqrt(Math.max(0, 37 ** 2 - d ** 2 / 4));
    const knee: Pair = [dx / 2 + (dy / d) * bend, dy / 2 - (dx / d) * bend];
    const ankle: Pair = [dx, dy];
    line([[0, 0], knee, ankle], '#673725', 13);
    line([[1, 0], knee, ankle], front ? '#b8653d' : '#8c472c', 11);
    line(
      [
        [knee[0] + 4, knee[1]],
        [dx + 3, dy - 1],
      ],
      front ? '#e09256' : '#a75b35',
      2.5,
    );
    const hem: Pair = [knee[0] * 0.58, knee[1] * 0.58];
    line([[0, -2], hem], front ? '#244b46' : '#152e30', 20);
    line(
      [
        [-5, 0],
        [hem[0] - 5, hem[1]],
      ],
      front ? '#82b7a2' : '#3a6353',
      2,
    );
    line([[dx * 0.72 + knee[0] * 0.28, dy * 0.72 + knee[1] * 0.28], ankle], front ? ivory : '#caa77d', 10);
    c.save();
    c.translate(dx, dy);
    c.rotate(-0.52 * tuck);
    fillPath(c, 'M-7 -3 Q0 1 5 -4 L11 0 Q21 1 19 7 L-7 7Z', front ? '#dd5628' : '#8d3827');
    line(
      [
        [-6, 6.5],
        [12, 6.5],
        [18, 5],
      ],
      ivory,
      3,
    );
    line(
      [
        [5, 0],
        [9, 2],
      ],
      ivory,
      1.6,
    );
    c.restore();
  }
  leg(false);
  leg(true);
  c.rotate(lean);
  function arm(front: boolean) {
    const a = (front ? -0.25 : 0.36) - 1.4 * load + 2.35 * reach + 1.17 * tuck + 1.76 * absorb;
    const b = a + 0.39 + 0.4 * reach + 0.48 * tuck + (front ? 0.12 : -0.2);
    const shoulder: Pair = [front ? -7 : 9, -44];
    const elbow: Pair = [shoulder[0] + 28 * Math.sin(a), shoulder[1] + 28 * Math.cos(a)];
    const wrist: Pair = [elbow[0] + 25 * Math.sin(b), elbow[1] + 25 * Math.cos(b)];
    const hand: Pair = [wrist[0] + 10 * Math.sin(b), wrist[1] + 10 * Math.cos(b)];
    line([shoulder, elbow, wrist], '#753923', 12);
    line([shoulder, elbow, wrist, hand], front ? '#c87545' : '#93502f', 9);
    if (front) {
      line(
        [
          [shoulder[0] - 2, -46],
          [elbow[0] - 2, elbow[1] - 2],
          [wrist[0] - 2, wrist[1] - 2],
        ],
        '#eea967',
        2,
      );
      line([wrist, [wrist[0] + 2 * Math.sin(b), wrist[1] + 2 * Math.cos(b)]], ivory, 10);
    }
  }
  arm(false);
  line(
    [
      [2, -45],
      [3, -62],
    ],
    '#914325',
    14,
  );
  const shirt = c.createLinearGradient(-18, -18, 17, -23);
  shirt.addColorStop(0, '#892f20');
  shirt.addColorStop(0.58, '#d05626');
  shirt.addColorStop(1, '#ff9653');
  fillPath(c, 'M-17 0 Q-14 -17 -17 -37 Q-18 -54 -6 -54 Q11 -58 16 -42 L14 -15 L19 -4 Q5 5 -17 0Z', shirt);
  line(
    [
      [-6, -53],
      [5, -47],
      [11, -51],
    ],
    '#ffce7c',
    2.4,
  );
  line(
    [
      [-13, -7],
      [1, -9],
      [10, -8],
    ],
    '#a63c20',
    1.8,
  );
  c.fillStyle = ivory;
  c.font = 'bold 20px Georgia';
  c.fillText('7', -2, -18);
  c.save();
  c.translate(3, -69);
  c.rotate(-lean * 0.82 - 0.28 * reach + 0.24 * tuck + 0.28 * settle);
  const face = c.createRadialGradient(10, -6, 1, 3, 0, 20);
  face.addColorStop(0, '#fabb76');
  face.addColorStop(1, '#aa522e');
  fillPath(c, 'M-12 -9 Q2 -21 13 -9 L14 -2 18 3 14 5 Q14 18 3 16 L-10 10Z', face);
  fillPath(
    c,
    'M-9 6 Q-18 3 -16 -7 Q-21 -15 -13 -17 Q-13 -23 -5 -21 Q1 -26 6 -22 Q14 -24 15 -18 Q21 -12 13 -8 Q9 -6 1 -9 L-5 2Z',
    '#202d29',
  );
  line(
    [
      [-13, -15],
      [-7, -18],
      [1, -18],
    ],
    '#644337',
    2.6,
  );
  line(
    [
      [-7, 2],
      [-6, 5],
    ],
    '#d67f4e',
    6,
  );
  line(
    [
      [6, -5],
      [12, -5 + 2 * load],
    ],
    dark,
    1.9,
  );
  line(
    [
      [11, -1],
      [11, 1],
    ],
    dark,
    2.7,
  );
  line(
    [
      [5, 9],
      [9, 9 + (hit ? 3 : -1) * settle],
      [12, 9],
    ],
    dark,
    1.5,
  );
  c.restore();
  arm(true);
  c.restore();
}

export function paintJump(c: Canvas, trial: Trial, earth: Trial, seconds: number) {
  const pose = jumpPose(trial, seconds);
  const target = board + scale * earth.measure;
  const diff = trial.measure - earth.measure;
  const landed = pose.t >= trial.duration;
  const hit = Math.abs(diff) <= 0.03;
  const sand = c.createLinearGradient(0, ground, 0, 300);
  sand.addColorStop(0, '#ffe2a5');
  sand.addColorStop(0.23, '#deb275');
  sand.addColorStop(1, '#a96b40');
  c.fillStyle = sand;
  c.fillRect(0, ground, 480, 44);
  for (let i = 0; i < 520; i++) {
    c.fillStyle = i % 3 === 0 ? '#78432247' : '#ffe3a95c';
    c.fillRect((i * 173.1) % 480, ground + ((i * i * 0.47) % 44), 1 + (i % 4), 0.9);
  }
  c.fillStyle = '#9a492b';
  c.fillRect(0, ground, board + 32, 44);
  c.fillStyle = ivory;
  c.fillRect(board - 2, ground, 4, 44);
  c.fillRect(target - 2, ground, 4, 44);
  for (let i = 0; i < 44; i++) {
    c.fillStyle = dark;
    c.fillRect(board + (scale * i) / 10, 291, 1, i % 5 === 0 ? 9 : 4);
  }
  strokePath(
    c,
    [
      [target, ground],
      [target, 68],
    ],
    '#fff2ceaa',
    1.6,
    [4, 5],
  );
  fillPath(c, `M${target} 66 l20 6 -20 7Z`, '#ed693b');
  if (!landed) badge(c, 'Earth mark', target, 278);
  else badge(c, 'Earth mark', target, 50);
  const path = (flight: Trial, time: number) =>
    Array.from({ length: 49 }, (_, i): Pair => {
      const pt = flight.sample((time * i) / 48);
      return [board + scale * pt.x, hipHeight - scale * pt.y];
    });
  strokePath(c, path(earth, earth.duration), '#fff5cfab', 1.7, [4, 4]);
  if (pose.t > 0)
    glowRibbon(c, path(trial, Math.min(pose.t, trial.duration)), palette.goldBright, palette.goldGlow, 2.3);
  contactShadow(c, pose.x, ground + 2, 34 + pose.tuck * 12, 5, 0.42 - 0.24 * pose.tuck);
  athlete(c, pose, hit);
  if (pose.t >= 0 && pose.t <= trial.duration) {
    c.fillStyle = ivory;
    c.beginPath();
    c.arc(pose.x, pose.y, 3, 0, Math.PI * 2);
    c.fill();
  }
  if (!landed) return;
  // Recover g from the same trajectory so grains fall at the selected rate.
  const g = (8 * trial.sample(trial.duration / 2).y) / trial.duration ** 2;
  for (let i = 0; i < 58; i++) {
    const age = pose.after - (i % 6) * 0.009;
    const rise = (0.38 + ((i * 13) % 23) * 0.061) * age - (g * age * age) / 2;
    if (age < 0 || rise < 0) continue;
    c.fillStyle = i % 2 ? '#ffdf9e' : '#b27239';
    const offset = (i % 2 ? 1 : -1) * (10 + age * scale * (0.14 + (i % 11) * 0.14));
    c.fillRect(pose.x + offset, ground - rise * scale, 2, 1.6);
  }
  strokePath(
    c,
    [
      [target, 265],
      [pose.x, 265],
      [pose.x, 257],
    ],
    dark,
    2,
  );
  badge(c, hit ? 'On the mark' : (diff > 0 ? '+' : '') + diff.toFixed(2) + ' m', (target + pose.x) / 2, 278);
}

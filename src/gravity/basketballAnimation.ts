import { court } from '../science/basketball';
import { badge, calloutPill, contactShadow, glowRibbon, palette, type Pair } from './drawing';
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
  c.rotate(rotation);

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
  // Seam lines
  stroke(c, [[-radius, 0], [radius, 0]], 'rgba(54, 24, 12, 0.72)', 1);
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

function sam(c: CanvasRenderingContext2D, lift: number, reaction: number, miss: number) {
  const crouch = 7 * (1 - lift);
  const hop = Math.sin(Math.min(1, lift) * Math.PI) * 5;
  c.save();
  c.translate(0, crouch - hop);

  // Back & front legs with warm shading
  stroke(c, [[62, 236], [55, 248], [51, 265 - crouch]], '#7a4a31', 9);
  stroke(c, [[76, 235], [83, 250], [84, 266 - crouch]], skin, 9);
  stroke(c, [[51, 258 - crouch], [51, 266 - crouch]], '#e7dfbd', 7);
  stroke(c, [[84, 258 - crouch], [84, 266 - crouch]], '#e7dfbd', 7);
  shape(c, new Path2D(`M44 ${263 - crouch} Q50 ${260 - crouch} 56 ${265 - crouch} L64 ${267 - crouch} L64 ${271 - crouch} H43Z`), '#21483f');
  shape(c, new Path2D(`M78 ${263 - crouch} Q85 ${260 - crouch} 90 ${265 - crouch} L99 ${267 - crouch} V271 H77Z`), '#21483f');
  stroke(c, [[44, 270 - crouch], [64, 270 - crouch]], '#f6edcc', 2);
  stroke(c, [[79, 270 - crouch], [98, 270 - crouch]], '#f6edcc', 2);

  // Shorts
  shape(c, new Path2D('M54 224 Q68 221 82 224 L84 243 70 244 67 235 64 244 51 242Z'), '#214842');
  stroke(c, [[76, 228], [78, 240]], '#86ae92', 2);

  // Shaded jersey #7
  const gJersey = c.createLinearGradient(52, 200, 80, 226);
  gJersey.addColorStop(0, '#b54c28');
  gJersey.addColorStop(0.65, shirt);
  gJersey.addColorStop(1, '#ee8a58');
  shape(c, new Path2D('M60 200 Q71 196 80 204 L78 226 Q65 230 52 225 L55 211Z'), gJersey);
  stroke(c, [[62, 202], [69, 206], [75, 201]], '#f0bd7a', 2);
  c.fillStyle = '#faf0c8';
  c.font = 'bold 10px Georgia, serif';
  c.fillText('7', 65, 219);

  // Head tracks the ball upward after release
  c.save();
  c.translate(69, 191);
  c.rotate(-0.14 * lift - 0.12 * reaction);
  const gFace = c.createRadialGradient(4, -2, 1, 0, 0, 14);
  gFace.addColorStop(0, lightSkin);
  gFace.addColorStop(1, skin);
  shape(c, new Path2D('M-8 -7 Q2 -15 9 -6 L10 0 14 4 9 6 Q8 15 0 13 L-6 8Z'), gFace);
  shape(c, new Path2D('M-9 -5 Q-14 -12 -8 -17 Q-6 -21 -1 -18 Q3 -23 7 -18 Q13 -19 13 -13 Q11 -6 5 -7 L-1 -8 -4 0 -8 0Z'), '#23342b');
  c.fillStyle = ink;
  c.beginPath();
  c.ellipse(8, 0, 1.15, 1.5 + reaction * 0.9, 0, 0, Math.PI * 2);
  c.fill();
  stroke(c, [[4, -5 - reaction * 2.2], [9.5, -5]], ink, 1.25);
  if (Math.abs(miss) > 0.05) {
    c.beginPath();
    c.ellipse(5.2, 8, 1.5 + reaction, 1.1 + reaction * 1.6, 0, 0, Math.PI * 2);
    c.fill();
  } else {
    stroke(c, [[2, 7], [5.2, 9.4 + reaction], [8.5, 7]], ink, 1.2);
  }
  c.restore();

  // Shooting arm unfolds to the exact release point, then relaxes
  const lower = reaction * 17;
  const handX = 84 + 6 * lift - 7 * reaction;
  const handY = 198 - 37 * lift + lower;
  const elbowX = 88 - 7 * lift;
  const elbowY = 212 - 30 * lift + lower * 0.5;
  stroke(c, [[76, 207], [elbowX, elbowY], [handX, handY + 5]], '#864f37', 8);
  stroke(c, [[75, 205], [elbowX, elbowY - 2], [handX, handY + 3]], lightSkin, 5);
  stroke(c, [[handX, handY + 3], [handX + 5, handY + 5]], lightSkin, 3);
  stroke(c, [[58, 207], [68, 194 - lift * 13], [handX - 8, handY + 5]], skin, 5);
  c.restore();
}

export function paintBasketball(c: CanvasRenderingContext2D, trial: Trial, seconds: number, earthTrial?: Trial) {
  const flightTime = Math.max(0, seconds - shotPreparation);
  const progress = ease(seconds / shotPreparation);
  const finish = ease((flightTime - trial.duration) / 0.42);
  const map = (x: number, y: number): Pair => [90 + x * 51, 268 - y * 51];
  const rim = map(court.rimDistance, court.rimHeight);
  const made = Math.abs(trial.measure) < 0.005;
  c.lineCap = 'round';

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
  stroke(c, [[309, rim[1] - 18], [309, rim[1] - 2]], '#c9532b', 2.4);
  c.restore();

  // Multi-strand physics net that whips/swishes on a make!
  const swishPhase = made && finish > 0 ? Math.sin(finish * Math.PI * 1.4) * Math.exp(-finish * 1.2) : 0;
  const swish = swishPhase * 7.5;
  for (let i = -12; i <= 12; i += 6) {
    const botX = rim[0] + i * 0.65 + swish * (i >= 0 ? 0.55 : -0.35);
    const botY = rim[1] + 20 - Math.abs(swish) * 0.35;
    stroke(c, [[rim[0] + i, rim[1]], [botX, botY]], 'rgba(255, 248, 224, 0.92)', 1.3);
  }
  stroke(c, [[rim[0] - 11 - swish * 0.25, rim[1] + 7], [rim[0] + 11 + swish * 0.25, rim[1] + 7]], 'rgba(255, 248, 224, 0.78)', 1.1);
  stroke(c, [[rim[0] - 9 - swish * 0.35, rim[1] + 14], [rim[0] + 9 + swish * 0.35, rim[1] + 14]], 'rgba(255, 248, 224, 0.78)', 1.1);
  // Metallic rim with specular top highlight
  stroke(c, [[rim[0] - 15, rim[1]], [rim[0] + 15, rim[1]]], '#b94924', 3.6);
  stroke(c, [[rim[0] - 13, rim[1] - 1], [rim[0] + 13, rim[1] - 1]], '#f59c6c', 1.1);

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

  sam(c, progress, finish, trial.measure);

  // Active 3D basketball + altitude-responsive ground shadow
  const p = trial.sample(Math.min(flightTime, trial.duration));
  const position: Pair =
    seconds < shotPreparation
      ? [84 + 6 * progress, 198 - 37 * progress + 7 * (1 - progress)]
      : map(p.x, p.y);
  if (seconds >= shotPreparation) {
    const altFrac = Math.min(1, Math.max(0, p.y / 5.5));
    contactShadow(c, position[0], 271, 12 * (1 - altFrac * 0.5), 3, 0.28 * (1 - altFrac * 0.55));
  }
  drawBall(c, position[0], position[1], flightTime * 8.5);

  // Golden swish sparkle burst on a make!
  if (made && finish > 0.05 && finish < 0.95) {
    c.save();
    c.globalAlpha = Math.sin(finish * Math.PI) * 0.85;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const r1 = 10 + finish * 12;
      const r2 = 16 + finish * 18;
      stroke(
        c,
        [[rim[0] + Math.cos(a) * r1, rim[1] + Math.sin(a) * r1], [rim[0] + Math.cos(a) * r2, rim[1] + Math.sin(a) * r2]],
        palette.goldBright,
        1.8,
      );
    }
    c.restore();
  }

  // Editorial reaction pill + labeled rim offset bracket
  if (finish > 0.02) {
    const text = made
      ? 'Right on the mark.'
      : trial.measure > 0
        ? 'The hoop was down there.'
        : 'A little more next time.';
    calloutPill(c, text, 16, 16, finish, made ? 'good' : 'alert');

    if (!made) {
      c.save();
      c.globalAlpha = finish;
      const bx = rim[0] + 24;
      c.setLineDash([4, 3]);
      stroke(c, [[bx, rim[1]], [bx, position[1]]], palette.goldBright, 2);
      c.setLineDash([]);
      stroke(c, [[bx - 5, rim[1]], [bx + 5, rim[1]]], palette.goldBright, 2);
      stroke(c, [[bx - 5, position[1]], [bx + 5, position[1]]], palette.goldBright, 2);
      const tag = `${trial.measure > 0 ? '+' : ''}${trial.measure.toFixed(2)} m`;
      const ty = Math.min(266, Math.max(24, (rim[1] + position[1]) / 2));
      badge(c, tag, bx + 32, ty);
      c.restore();
    }
  }
}

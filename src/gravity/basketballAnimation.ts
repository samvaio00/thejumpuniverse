import { court } from '../science/basketball';
import type { Trial } from './scenes';

export const shotPreparation = .85;
export const shotReaction = 1.6;

const ink = '#243b36';
const skin = '#b76b48';
const lightSkin = '#d49164';
const shirt = '#d86c39';

function ease(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

function stroke(c: CanvasRenderingContext2D, points: number[][], color: string, width: number) {
  c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function shape(c: CanvasRenderingContext2D, path: Path2D, color: string) {
  c.fillStyle = color;
  c.fill(path);
}

function ball(c: CanvasRenderingContext2D, x: number, y: number, rotation: number) {
  c.save();
  c.translate(x, y);
  c.rotate(rotation);
  c.beginPath();
  c.arc(0, 0, 7, 0, Math.PI * 2);
  c.fillStyle = '#d88637';
  c.fill();
  c.clip();
  c.fillStyle = '#b6532c';
  c.fillRect(-7, 2, 14, 7);
  stroke(c, [[-7, 0], [7, 0]], '#573a26', .9);
  c.beginPath();
  c.ellipse(0, 0, 3, 7, 0, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

function sam(c: CanvasRenderingContext2D, lift: number, reaction: number, miss: number) {
  const crouch = 6 * (1 - lift);
  c.save();
  c.translate(0, crouch);
  // Back leg and sock, then the front leg with a separate knee.
  stroke(c, [[62, 236], [55, 248], [51, 265 - crouch]], '#784a32', 9);
  stroke(c, [[76, 235], [83, 250], [84, 266 - crouch]], skin, 9);
  stroke(c, [[51, 258 - crouch], [51, 266 - crouch]], '#e7dfbd', 7);
  stroke(c, [[84, 258 - crouch], [84, 266 - crouch]], '#e7dfbd', 7);
  shape(c, new Path2D(`M44 ${263-crouch} Q50 ${260-crouch} 56 ${265-crouch} L64 ${267-crouch} L64 ${271-crouch} H43Z`), '#254d43');
  shape(c, new Path2D(`M78 ${263-crouch} Q85 ${260-crouch} 90 ${265-crouch} L99 ${267-crouch} V271 H77Z`), '#254d43');
  stroke(c, [[44, 270 - crouch], [64, 270 - crouch]], '#f6edcc', 2);
  stroke(c, [[79, 270 - crouch], [98, 270 - crouch]], '#f6edcc', 2);
  shape(c, new Path2D('M54 224 Q68 221 82 224 L84 243 70 244 67 235 64 244 51 242Z'), '#234b45');
  stroke(c, [[76, 228], [78, 240]], '#80a58a', 2);
  shape(c, new Path2D('M60 200 Q71 196 80 204 L78 226 Q65 230 52 225 L55 211Z'), shirt);
  shape(c, new Path2D('M56 208 L60 205 62 222 76 225 53 225Z'), '#ad4f2c');
  stroke(c, [[62, 202], [69, 206], [75, 201]], '#e5ab6c', 2);
  c.fillStyle = '#f3dfad';
  c.font = 'bold 10px Georgia';
  c.fillText('7', 65, 219);
  // The face follows the ball after release. Expression develops at the hoop plane.
  c.save();
  c.translate(69, 191);
  c.rotate(-.12 * lift - .12 * reaction);
  shape(c, new Path2D('M-8 -7 Q2 -15 9 -6 L10 0 14 4 9 6 Q8 15 0 13 L-6 8Z'), skin);
  shape(c, new Path2D('M-9 -5 Q-14 -12 -8 -17 Q-6 -21 -1 -18 Q3 -23 7 -18 Q13 -19 13 -13 Q11 -6 5 -7 L-1 -8 -4 0 -8 0Z'), '#293b32');
  shape(c, new Path2D('M4 -5 L8 -4 8 2 5 3Z'), lightSkin);
  c.fillStyle = ink;
  c.beginPath();
  c.ellipse(8, 0, 1.1, 1.4 + reaction * .9, 0, 0, Math.PI * 2);
  c.fill();
  stroke(c, [[4, -5 - reaction * 2], [9, -5]], ink, 1.2);
  if (Math.abs(miss) > .05) {
    c.beginPath();
    c.ellipse(5, 8, 1.4 + reaction, 1 + reaction * 1.7, 0, 0, Math.PI * 2);
    c.fill();
  } else {
    stroke(c, [[2, 7], [5, 9 + reaction], [8, 7]], ink, 1.1);
  }
  c.restore();
  // Shooting arm unfolds to the actual release point, then relaxes.
  const lower = reaction * 17;
  const handX = 84 + 6 * lift - 7 * reaction;
  const handY = 198 - 37 * lift + lower;
  const elbowX = 88 - 7 * lift;
  const elbowY = 212 - 30 * lift + lower * .5;
  stroke(c, [[76, 207], [elbowX, elbowY], [handX, handY + 5]], '#864f37', 8);
  stroke(c, [[75, 205], [elbowX, elbowY - 2], [handX, handY + 3]], lightSkin, 5);
  stroke(c, [[handX, handY + 3], [handX + 5, handY + 5]], lightSkin, 3);
  stroke(c, [[58, 207], [68, 194 - lift * 13], [handX - 8, handY + 5]], skin, 5);
  c.restore();
}

export function paintBasketball(c: CanvasRenderingContext2D, trial: Trial, seconds: number, earthTrial?: Trial) {
  const flightTime = Math.max(0, seconds - shotPreparation);
  const progress = ease(seconds / shotPreparation);
  const finish = ease((flightTime - trial.duration) / .45);
  const map = (x: number, y: number): [number, number] => [90 + x * 51, 268 - y * 51];
  const rim = map(court.rimDistance, court.rimHeight);
  const made = Math.abs(trial.measure) < .005;
  c.lineCap = 'round';
  // Anchor the court with contact shadows and a visibly constructed backboard.
  c.fillStyle = '#183b3540';
  c.beginPath();
  c.ellipse(70, 273, 37, 5, 0, 0, Math.PI * 2);
  c.fill();
  stroke(c, [[341, 270], [341, rim[1] - 46], [314, rim[1] - 46]], ink, 7);
  c.fillStyle = '#e7ead8';
  c.fillRect(309, rim[1] - 57, 6, 61);
  stroke(c, [[310, rim[1] - 18], [310, rim[1] - 2]], '#ad5637', 2);
  const swish = made && finish > 0 ? Math.sin(finish * Math.PI) * 4.5 : 0;
  for (let i = -12; i <= 12; i += 6) {
    stroke(c, [[rim[0] + i, rim[1]], [rim[0] + i * .65 + swish * (i >= 0 ? 0.4 : -0.4), rim[1] + 19 - Math.abs(swish) * 0.4]], '#fff6d8', 1.2);
  }
  stroke(c, [[rim[0] - 12 - swish * 0.3, rim[1] + 10], [rim[0] + 12 + swish * 0.3, rim[1] + 10]], '#fff6d8', 1.1);
  stroke(c, [[rim[0] - 14, rim[1]], [rim[0] + 14, rim[1]]], '#b9542e', 3.2);
  // Subtle dashed Earth reference arc so the gravity shift is legible in flight.
  if (earthTrial) {
    c.save();
    c.setLineDash([5, 5]);
    const earthPoints = Array.from({ length: 42 }, (_, i) => {
      const ep = earthTrial.sample(earthTrial.duration * i / 41);
      return map(ep.x, ep.y);
    });
    stroke(c, earthPoints, 'rgba(255, 247, 223, 0.55)', 1.8);
    c.restore();
  }
  // Reveal the traveled path progressively rather than drawing the answer first.
  const end = Math.min(flightTime, trial.duration);
  const points = Array.from({ length: 50 }, (_, i) => {
    const p = trial.sample(end * i / 49);
    return map(p.x, p.y);
  });
  if (seconds >= shotPreparation) {
    stroke(c, points, '#ffe4a3', 2.4);
    // Equal-time stroboscopic dots make hangtime differences visible.
    c.fillStyle = '#fff7df';
    for (let t = .14; t < end; t += .14) {
      const m = trial.sample(t);
      const [mx, my] = map(m.x, m.y);
      c.beginPath();
      c.arc(mx, my, 2.2, 0, Math.PI * 2);
      c.fill();
    }
  }
  sam(c, progress, finish, trial.measure);
  const p = trial.sample(Math.min(flightTime, trial.duration));
  const position = seconds < shotPreparation
    ? [84 + 6 * progress, 198 - 37 * progress + 6 * (1 - progress)]
    : map(p.x, p.y);
  ball(c, position[0], position[1], flightTime * 8);
  if (finish > 0) {
    // The model stops at the hoop plane. This marker reports the measured outcome.
    c.save();
    c.globalAlpha = finish;
    const difference = Math.abs(trial.measure);
    const text = made ? 'Right on the mark.' :
      trial.measure > 0 ? 'The hoop was down there.' : 'A little more next time.';
    c.font = 'italic 15px Georgia';
    const width = c.measureText(text).width + 20;
    c.fillStyle = '#faf7eff2';
    c.strokeStyle = made ? '#244c40' : '#b24727';
    c.lineWidth = 1.4;
    c.beginPath();
    c.roundRect(20, 18, width, 30, 5);
    c.fill();
    c.stroke();
    c.fillStyle = made ? ink : '#8c3318';
    c.fillText(text, 30, 38);
    if (!made) {
      const bx = rim[0] + 22;
      c.setLineDash([3, 4]);
      stroke(c, [[bx, rim[1]], [bx, position[1]]], '#fff3cc', 1.8);
      c.setLineDash([]);
      stroke(c, [[bx - 4, rim[1]], [bx + 4, rim[1]]], '#fff3cc', 1.6);
      stroke(c, [[bx - 4, position[1]], [bx + 4, position[1]]], '#fff3cc', 1.6);
      const tag = `${trial.measure > 0 ? '+' : ''}${trial.measure.toFixed(2)} m`;
      c.font = '700 10.5px system-ui, sans-serif';
      const tw = c.measureText(tag).width + 10;
      const ty = Math.min(272, Math.max(18, (rim[1] + position[1]) / 2 - 9));
      c.fillStyle = 'rgba(24, 53, 47, 0.9)';
      c.beginPath();
      c.roundRect(bx + 7, ty, tw, 18, 4);
      c.fill();
      c.fillStyle = '#ffe4a3';
      c.fillText(tag, bx + 12, ty + 12.5);
    }
    c.restore();
  }
}

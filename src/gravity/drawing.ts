export const palette = {
  ink: '#203631',
  inkSoft: '#35514b',
  forest: '#244c40',
  cream: '#faf7ef',
  creamWarm: '#fff4d6',
  gold: '#f2be5c',
  goldBright: '#ffe4a3',
  coral: '#d86c39',
  coralDeep: '#b24727',
  teal: '#2e7d75',
  aqua: '#4eb8a6',
  water: '#3d99a8',
  waterLight: '#9be0e6',
  coffee: '#5a311d',
  coffeeLight: '#8a5233',
  skin: '#b76b48',
  skinLight: '#d49164',
  skinShadow: '#874c31',
  hair: '#293b32',
  shadow: 'rgba(20, 44, 38, 0.28)',
};

export type Mood = 'neutral' | 'happy' | 'surprised' | 'strained' | 'impatient';

export function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
}

export function easeSmooth(v: number) {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(v: number) {
  const t = clamp01(v);
  return 1 - (1 - t) ** 3;
}

export function easeOutBack(v: number) {
  const t = clamp01(v);
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
}

export function strokePath(
  c: CanvasRenderingContext2D,
  points: [number, number][],
  color: string,
  width: number,
  dash?: number[],
) {
  if (points.length < 2) return;
  c.save();
  if (dash) c.setLineDash(dash);
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
  c.restore();
}

export function fillPath(c: CanvasRenderingContext2D, path: string, color: string) {
  c.fillStyle = color;
  c.fill(new Path2D(path));
}

export function contactShadow(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry = 4.5, alpha = 0.28) {
  c.save();
  c.fillStyle = `rgba(18, 44, 38, ${alpha})`;
  c.beginPath();
  c.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

export function calloutPill(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  alpha = 1,
  tone: 'neutral' | 'good' | 'alert' = 'neutral',
) {
  if (alpha <= 0.01) return;
  c.save();
  c.globalAlpha = clamp01(alpha);
  c.font = 'italic 14px Georgia, serif';
  const padX = 10;
  const width = c.measureText(text).width + padX * 2;
  const height = 27;
  const left = Math.min(466 - width, Math.max(14, x));
  const top = Math.min(286 - height, Math.max(12, y));
  c.fillStyle = 'rgba(250, 247, 239, 0.95)';
  c.strokeStyle = tone === 'alert' ? '#b24727' : tone === 'good' ? '#244c40' : 'rgba(32, 54, 49, 0.35)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.roundRect(left, top, width, height, 5);
  c.fill();
  c.stroke();
  c.fillStyle = tone === 'alert' ? '#8c3318' : palette.ink;
  c.fillText(text, left + padX, top + 18.5);
  c.restore();
}

export function badge(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bg = 'rgba(24, 53, 47, 0.88)',
  fg = palette.creamWarm,
) {
  c.save();
  c.font = '700 10.5px system-ui, sans-serif';
  const w = c.measureText(text).width + 12;
  const h = 19;
  const left = Math.min(468 - w, Math.max(10, x - w / 2));
  const top = Math.min(288 - h, Math.max(10, y - h / 2));
  c.fillStyle = bg;
  c.beginPath();
  c.roundRect(left, top, w, h, 4);
  c.fill();
  c.fillStyle = fg;
  c.fillText(text, left + 6, top + 13);
  c.restore();
}

export function measureBracketH(
  c: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  label: string,
  color = palette.creamWarm,
) {
  if (Math.abs(x2 - x1) < 3) return;
  c.save();
  strokePath(c, [[x1, y - 5], [x1, y + 5]], color, 1.8);
  strokePath(c, [[x2, y - 5], [x2, y + 5]], color, 1.8);
  strokePath(c, [[x1, y], [x2, y]], color, 1.8, [4, 3]);
  badge(c, label, (x1 + x2) / 2, y - 14);
  c.restore();
}

export function measureBracketV(
  c: CanvasRenderingContext2D,
  x: number,
  y1: number,
  y2: number,
  label: string,
  labelOffsetX = 34,
  color = palette.creamWarm,
) {
  if (Math.abs(y2 - y1) < 3) return;
  c.save();
  strokePath(c, [[x - 5, y1], [x + 5, y1]], color, 1.8);
  strokePath(c, [[x - 5, y2], [x + 5, y2]], color, 1.8);
  strokePath(c, [[x, y1], [x, y2]], color, 1.8, [4, 3]);
  badge(c, label, x + labelOffsetX, (y1 + y2) / 2);
  c.restore();
}

function drawFace(
  c: CanvasRenderingContext2D,
  mood: Mood,
  facing = 1,
) {
  c.save();
  c.scale(facing, 1);
  // Eye
  c.fillStyle = palette.ink;
  c.beginPath();
  const eyeRy = mood === 'surprised' ? 2.2 : mood === 'strained' ? 0.9 : 1.5;
  c.ellipse(5, -1, 1.3, eyeRy, 0, 0, Math.PI * 2);
  c.fill();
  // Eyebrow
  const browY = mood === 'surprised' ? -6.5 : mood === 'impatient' ? -4 : -5;
  const browTilt = mood === 'strained' ? 1.5 : mood === 'impatient' ? 1 : 0;
  strokePath(c, [[2.5, browY - browTilt], [7.5, browY + browTilt]], palette.ink, 1.3);
  // Mouth
  if (mood === 'surprised') {
    c.fillStyle = palette.ink;
    c.beginPath();
    c.ellipse(5, 5.2, 2.2, 2.5, 0, 0, Math.PI * 2);
    c.fill();
  } else if (mood === 'happy') {
    strokePath(c, [[2.5, 4.5], [5.2, 6.6], [7.8, 4.6]], palette.ink, 1.3);
  } else if (mood === 'strained') {
    strokePath(c, [[2.5, 5.5], [5, 4.6], [7.5, 5.8]], palette.ink, 1.3);
  } else if (mood === 'impatient') {
    strokePath(c, [[2.5, 5.2], [7.5, 4.9]], palette.ink, 1.3);
  } else {
    strokePath(c, [[3, 5], [7, 5.4]], palette.ink, 1.2);
  }
  c.restore();
}

export function drawJo(
  c: CanvasRenderingContext2D,
  x: number,
  feetY: number,
  opts: {
    mood?: Mood;
    facing?: 1 | -1;
    lean?: number;
    armTarget?: [number, number];
    scale?: number;
  } = {},
) {
  const { mood = 'neutral', facing = 1, lean = 0, armTarget = [26, -68], scale = 1 } = opts;
  c.save();
  c.translate(x, feetY);
  c.scale(scale, scale);
  contactShadow(c, 0, 2, 22, 4.5);

  // Legs & shoes
  strokePath(c, [[-5, -42], [-8, -20], [-9, -3]], '#1c3a3e', 8.5);
  strokePath(c, [[6, -42], [9, -20], [10, -3]], '#28545a', 8.5);
  fillPath(c, 'M-15 -5 Q-9 -8 -2 -4 L-1 0 H-16 Z', '#354844');
  fillPath(c, 'M4 -5 Q11 -8 18 -4 L19 0 H3 Z', '#354844');

  // Torso (teal cardigan over warm cream top)
  c.save();
  c.rotate(lean);
  fillPath(c, 'M-12 -82 Q0 -86 12 -82 L14 -40 Q0 -37 -14 -40 Z', palette.teal);
  fillPath(c, 'M-3 -82 L3 -82 L2 -41 L-2 -41 Z', palette.creamWarm);
  // Subtle cardigan lapels
  strokePath(c, [[-4, -82], [-3, -42]], '#1f5e57', 2);
  strokePath(c, [[4, -82], [3, -42]], '#1f5e57', 2);

  // Head & bun
  c.save();
  c.translate(0, -96);
  // Hair bun in back
  c.fillStyle = palette.hair;
  c.beginPath();
  c.arc(-11 * facing, -5, 6.5, 0, Math.PI * 2);
  c.fill();
  // Head
  c.fillStyle = palette.skinLight;
  c.beginPath();
  c.ellipse(0, 0, 9.5, 11, 0, 0, Math.PI * 2);
  c.fill();
  // Hair cap
  c.fillStyle = palette.hair;
  c.beginPath();
  c.ellipse(-2 * facing, -6, 10, 6.5, -0.15 * facing, 0, Math.PI * 2);
  c.fill();
  drawFace(c, mood, facing);
  c.restore();

  // Articulated front arm
  const [ax, ay] = armTarget;
  const elbowX = ax * 0.48;
  const elbowY = -74 + (ay + 74) * 0.55 + 6;
  strokePath(c, [[4 * facing, -76], [elbowX, elbowY], [ax, ay]], palette.teal, 6.5);
  c.fillStyle = palette.skinLight;
  c.beginPath();
  c.arc(ax, ay, 3.8, 0, Math.PI * 2);
  c.fill();

  c.restore();
  c.restore();
}

export function drawMaya(
  c: CanvasRenderingContext2D,
  x: number,
  feetY: number,
  opts: {
    mood?: Mood;
    facing?: 1 | -1;
    crouch?: number;
    stride?: number;
    ponytailAngle?: number;
    armMode?: 'balance' | 'watch' | 'relaxed';
    scale?: number;
  } = {},
) {
  const {
    mood = 'neutral',
    facing = 1,
    crouch = 0,
    stride = 0,
    ponytailAngle = 0,
    armMode = 'relaxed',
    scale = 1,
  } = opts;
  c.save();
  c.translate(x, feetY);
  c.scale(scale, scale);

  const hipY = -36 + crouch * 12;
  const kneeBend = crouch * 9;

  // Back & front legs
  strokePath(c, [[-3, hipY], [-7 - stride * 12 + kneeBend * facing, hipY + 18], [-8 - stride * 18, -3]], '#264352', 7.5);
  strokePath(c, [[4, hipY], [8 + stride * 14 + kneeBend * facing, hipY + 18], [10 + stride * 18, -3]], '#345d70', 7.5);
  // Sneakers
  strokePath(c, [[-11 - stride * 18, -2], [-2 - stride * 18, -2]], palette.creamWarm, 5);
  strokePath(c, [[7 + stride * 18, -2], [17 + stride * 18, -2]], palette.creamWarm, 5);

  // Sweater torso
  const shoulderY = hipY - 36;
  fillPath(c, `M-10 ${shoulderY} Q0 ${shoulderY - 4} 10 ${shoulderY} L11 ${hipY + 3} Q0 ${hipY + 6} -11 ${hipY + 3} Z`, '#d45c43');
  // Stripe accent
  strokePath(c, [[-9, shoulderY + 14], [9, shoulderY + 14]], '#f3d7a0', 3);

  // Head + dynamic ponytail
  c.save();
  c.translate(0, shoulderY - 12);
  // Ponytail
  c.save();
  c.translate(-8 * facing, -4);
  c.rotate(ponytailAngle);
  strokePath(c, [[0, 0], [-7 * facing, 4], [-11 * facing, 11]], palette.hair, 5);
  c.restore();
  // Head
  c.fillStyle = palette.skin;
  c.beginPath();
  c.ellipse(0, 0, 8.8, 10, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = palette.hair;
  c.beginPath();
  c.ellipse(-1.5 * facing, -5.5, 9, 6, -0.15 * facing, 0, Math.PI * 2);
  c.fill();
  drawFace(c, mood, facing);
  c.restore();

  // Arms
  if (armMode === 'balance') {
    strokePath(c, [[-6, shoulderY + 5], [-18, shoulderY + 10], [-25, shoulderY + 2]], '#d45c43', 5.5);
    strokePath(c, [[6, shoulderY + 5], [18, shoulderY + 2], [26, shoulderY - 6]], '#d45c43', 5.5);
  } else if (armMode === 'watch') {
    // Looking at wristwatch
    strokePath(c, [[4 * facing, shoulderY + 6], [14 * facing, shoulderY + 16], [19 * facing, shoulderY + 8]], '#d45c43', 5.5);
    c.fillStyle = palette.gold;
    c.beginPath();
    c.arc(18 * facing, shoulderY + 9, 2.4, 0, Math.PI * 2);
    c.fill();
  } else {
    strokePath(c, [[5 * facing, shoulderY + 6], [11 * facing, shoulderY + 18], [15 * facing, shoulderY + 26]], '#d45c43', 5.5);
  }

  c.restore();
}

export function drawSam(
  c: CanvasRenderingContext2D,
  x: number,
  feetY: number,
  opts: {
    mood?: Mood;
    crouch?: number;
    airborne?: number;
    lean?: number;
    scale?: number;
    showShadow?: boolean;
  } = {},
) {
  const { mood = 'neutral', crouch = 0, airborne = 0, lean = 0, scale = 1, showShadow = true } = opts;
  c.save();
  c.translate(x, feetY);
  c.scale(scale, scale);
  if (showShadow) contactShadow(c, 0, 2, 23, 4.5);

  const hipY = -36 + crouch * 11;
  // Legs
  if (airborne > 0.05) {
    // Athletic long-jump stride in air
    strokePath(c, [[-3, hipY], [-14 * airborne - 3, hipY + 14], [-22 * airborne - 4, hipY + 24]], palette.skinShadow, 8);
    strokePath(c, [[4, hipY], [14 * airborne + 6, hipY + 11], [22 * airborne + 8, hipY + 22]], palette.skin, 8);
    strokePath(c, [[-25 * airborne - 4, hipY + 24], [-17 * airborne - 2, hipY + 24]], '#254d43', 5);
    strokePath(c, [[19 * airborne + 6, hipY + 22], [29 * airborne + 10, hipY + 22]], '#254d43', 5);
  } else {
    const kb = crouch * 10;
    strokePath(c, [[-5, hipY], [-8 + kb, hipY + 17], [-9, -3]], palette.skinShadow, 8);
    strokePath(c, [[6, hipY], [9 + kb, hipY + 17], [10, -3]], palette.skin, 8);
    fillPath(c, 'M-15 -5 Q-9 -8 -2 -4 L0 0 H-16 Z', '#254d43');
    fillPath(c, 'M4 -5 Q11 -8 18 -4 L20 0 H3 Z', '#254d43');
  }

  c.save();
  c.translate(0, hipY);
  c.rotate(lean);

  // Shorts
  fillPath(c, 'M-12 -4 Q0 -7 12 -4 L13 10 L1 11 L0 4 L-1 11 L-13 10 Z', '#234b45');
  // Jersey #7
  fillPath(c, 'M-11 -38 Q0 -42 11 -38 L10 -3 Q0 0 -11 -3 Z', palette.coral);
  c.fillStyle = '#f3dfad';
  c.font = 'bold 10px Georgia, serif';
  c.fillText('7', -3, -18);

  // Head
  c.save();
  c.translate(0, -50);
  c.fillStyle = palette.skin;
  c.beginPath();
  c.ellipse(0, 0, 9, 10.5, 0, 0, Math.PI * 2);
  c.fill();
  // Curly hair crown
  fillPath(c, 'M-9 -4 Q-13 -11 -7 -15 Q-4 -19 1 -16 Q5 -20 9 -15 Q13 -15 11 -9 Q9 -4 4 -6 L-2 -7 -5 0 Z', palette.hair);
  drawFace(c, mood, 1);
  c.restore();

  // Arms
  if (airborne > 0.05) {
    strokePath(c, [[-6, -33], [-16 * airborne - 6, -24], [-22 * airborne - 8, -32]], palette.skinShadow, 5.5);
    strokePath(c, [[7, -33], [17 * airborne + 8, -28], [26 * airborne + 10, -38]], palette.skinLight, 5.5);
  } else {
    strokePath(c, [[7, -33], [12, -20], [11, -8]], palette.skinLight, 5.5);
  }

  c.restore();
  c.restore();
}

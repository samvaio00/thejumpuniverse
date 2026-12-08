export const palette = {
  ink: '#1a2f2a',
  inkSoft: '#324e47',
  forest: '#244c40',
  forestDark: '#17342b',
  cream: '#faf7ef',
  creamWarm: '#fff4d6',
  gold: '#f0b94f',
  goldBright: '#ffe8a8',
  goldGlow: 'rgba(255, 224, 140, 0.35)',
  coral: '#d96636',
  coralDeep: '#ad3f20',
  coralGlow: 'rgba(217, 102, 54, 0.32)',
  teal: '#2a7870',
  tealLight: '#49a69b',
  aqua: '#4bc0b0',
  water: '#2f8ea0',
  waterDeep: '#1d6475',
  waterLight: '#a9ebf0',
  coffee: '#4d2614',
  coffeeMid: '#763e22',
  coffeeCrema: '#c98850',
  skin: '#b76b48',
  skinLight: '#d89568',
  skinShadow: '#82462b',
  hair: '#22312a',
  hairHighlight: '#3d544a',
};

export type Mood = 'neutral' | 'happy' | 'surprised' | 'strained' | 'impatient';
export type Pair = [number, number];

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
  const c1 = 1.5;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
}

export function dampedSpring(t: number, freq = 10, decay = 5.5) {
  if (t <= 0) return 0;
  return 1 - Math.exp(-decay * t) * Math.cos(freq * t);
}

export function strokePath(
  c: CanvasRenderingContext2D,
  points: Pair[],
  color: string | CanvasGradient,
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

export function fillPath(c: CanvasRenderingContext2D, path: string, color: string | CanvasGradient) {
  c.fillStyle = color;
  c.fill(new Path2D(path));
}

/** Layered soft ground shadow (much faster than ctx.shadowBlur on mobile). */
export function contactShadow(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry = 5, alpha = 0.3) {
  if (rx <= 0.5) return;
  c.save();
  c.fillStyle = `rgba(14, 34, 29, ${alpha * 0.45})`;
  c.beginPath();
  c.ellipse(x, y, rx * 1.22, ry * 1.25, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = `rgba(14, 34, 29, ${alpha})`;
  c.beginPath();
  c.ellipse(x, y, rx * 0.78, ry * 0.75, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** Luminous layered trajectory ribbon with soft outer aura and crisp bright core. */
export function glowRibbon(
  c: CanvasRenderingContext2D,
  points: Pair[],
  coreColor = palette.goldBright,
  auraColor = palette.goldGlow,
  coreWidth = 2.6,
) {
  if (points.length < 2) return;
  strokePath(c, points, auraColor, coreWidth * 3.4);
  strokePath(c, points, coreColor, coreWidth);
}

/** Crisp editorial reaction pill in Georgia italic with subtle drop shadow. */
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
  c.font = 'italic 13.5px Georgia, serif';
  const padX = 11;
  const width = c.measureText(text).width + padX * 2 + 8;
  const height = 27;
  const left = Math.min(466 - width, Math.max(12, x));
  const top = Math.min(286 - height, Math.max(12, y));

  // Soft elevation shadow
  c.fillStyle = 'rgba(14, 34, 29, 0.22)';
  c.beginPath();
  c.roundRect(left, top + 2.5, width, height, 6);
  c.fill();

  c.fillStyle = 'rgba(250, 247, 239, 0.96)';
  c.strokeStyle = tone === 'alert' ? '#b84222' : tone === 'good' ? '#244c40' : 'rgba(26, 47, 42, 0.3)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.roundRect(left, top, width, height, 6);
  c.fill();
  c.stroke();

  // Accent dot on left
  c.fillStyle = tone === 'alert' ? '#c84b28' : tone === 'good' ? '#2a7870' : palette.gold;
  c.beginPath();
  c.arc(left + 8, top + height / 2, 2.6, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = tone === 'alert' ? '#852e15' : palette.ink;
  c.fillText(text, left + padX + 5, top + 18);
  c.restore();
}

export function badge(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bg = 'rgba(20, 44, 38, 0.9)',
  fg = palette.creamWarm,
) {
  c.save();
  c.font = '700 10.5px system-ui, -apple-system, sans-serif';
  const w = c.measureText(text).width + 13;
  const h = 19;
  const left = Math.min(468 - w, Math.max(10, x - w / 2));
  const top = Math.min(288 - h, Math.max(10, y - h / 2));
  c.fillStyle = 'rgba(10, 24, 20, 0.28)';
  c.beginPath();
  c.roundRect(left, top + 1.5, w, h, 4.5);
  c.fill();
  c.fillStyle = bg;
  c.beginPath();
  c.roundRect(left, top, w, h, 4.5);
  c.fill();
  c.strokeStyle = 'rgba(255, 244, 214, 0.22)';
  c.lineWidth = 0.9;
  c.stroke();
  c.fillStyle = fg;
  c.fillText(text, left + 6.5, top + 13);
  c.restore();
}

export function measureBracketH(
  c: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  label: string,
  color = palette.goldBright,
) {
  if (Math.abs(x2 - x1) < 3) return;
  c.save();
  strokePath(c, [[x1, y - 5], [x1, y + 5]], color, 2);
  strokePath(c, [[x2, y - 5], [x2, y + 5]], color, 2);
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
  color = palette.goldBright,
) {
  if (Math.abs(y2 - y1) < 3) return;
  c.save();
  strokePath(c, [[x - 5, y1], [x + 5, y1]], color, 2);
  strokePath(c, [[x - 5, y2], [x + 5, y2]], color, 2);
  strokePath(c, [[x, y1], [x, y2]], color, 1.8, [4, 3]);
  badge(c, label, x + labelOffsetX, (y1 + y2) / 2);
  c.restore();
}

function drawFace(c: CanvasRenderingContext2D, mood: Mood, facing = 1) {
  c.save();
  c.scale(facing, 1);
  // Subtle sunlit cheek highlight
  c.fillStyle = 'rgba(255, 224, 190, 0.28)';
  c.beginPath();
  c.ellipse(5.5, 2.5, 2.4, 1.6, 0, 0, Math.PI * 2);
  c.fill();
  // Eye + catchlight
  c.fillStyle = palette.ink;
  const eyeRy = mood === 'surprised' ? 2.3 : mood === 'strained' ? 0.95 : 1.6;
  c.beginPath();
  c.ellipse(5, -1, 1.35, eyeRy, 0, 0, Math.PI * 2);
  c.fill();
  if (mood !== 'strained') {
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(5.4, -1.6, 0.55, 0, Math.PI * 2);
    c.fill();
  }
  // Eyebrow
  const browY = mood === 'surprised' ? -6.8 : mood === 'impatient' ? -4.2 : -5.2;
  const browTilt = mood === 'strained' ? 1.6 : mood === 'impatient' ? 1.1 : -0.3;
  strokePath(c, [[2.4, browY - browTilt], [7.6, browY + browTilt]], palette.ink, 1.35);
  // Mouth
  if (mood === 'surprised') {
    c.fillStyle = palette.ink;
    c.beginPath();
    c.ellipse(5, 5.2, 2.1, 2.5, 0, 0, Math.PI * 2);
    c.fill();
  } else if (mood === 'happy') {
    strokePath(c, [[2.3, 4.4], [5.2, 6.8], [7.9, 4.5]], palette.ink, 1.4);
  } else if (mood === 'strained') {
    strokePath(c, [[2.4, 5.8], [5.1, 4.7], [7.6, 5.9]], palette.ink, 1.4);
  } else if (mood === 'impatient') {
    strokePath(c, [[2.5, 5.3], [7.6, 4.8]], palette.ink, 1.35);
  } else {
    strokePath(c, [[3, 5], [7.1, 5.4]], palette.ink, 1.25);
  }
  c.restore();
}

/** Expressive sunlit Jo (teal cardigan, warm blouse, hair bun). */
export function drawJo(
  c: CanvasRenderingContext2D,
  x: number,
  feetY: number,
  opts: {
    mood?: Mood;
    facing?: 1 | -1;
    lean?: number;
    armTarget?: Pair;
    scale?: number;
  } = {},
) {
  const { mood = 'neutral', facing = 1, lean = 0, armTarget = [26, -68], scale = 1 } = opts;
  c.save();
  c.translate(x, feetY);
  c.scale(scale, scale);
  contactShadow(c, 0, 2, 22, 4.5, 0.34);

  // Legs with sunlit side highlight
  strokePath(c, [[-5, -42], [-8, -20], [-9, -3]], '#183338', 8.5);
  strokePath(c, [[6, -42], [9, -20], [10, -3]], '#285258', 8.5);
  strokePath(c, [[8, -40], [11, -20], [11.5, -5]], 'rgba(130, 185, 182, 0.28)', 2);
  // Shoes with cream soles
  fillPath(c, 'M-16 -6 Q-9 -9 -2 -5 L-1 0 H-17 Z', '#2d3f3c');
  fillPath(c, 'M3 -6 Q11 -9 19 -5 L20 0 H2 Z', '#2d3f3c');
  strokePath(c, [[-16, -0.5], [-1, -0.5]], palette.creamWarm, 1.8);
  strokePath(c, [[3, -0.5], [19, -0.5]], palette.creamWarm, 1.8);

  c.save();
  c.rotate(lean);

  // Shaded teal cardigan
  const gTorso = c.createLinearGradient(-14, -82, 14, -40);
  gTorso.addColorStop(0, '#1f5e57');
  gTorso.addColorStop(0.65, palette.teal);
  gTorso.addColorStop(1, '#3e968b');
  fillPath(c, 'M-12 -82 Q0 -86 12 -82 L14 -40 Q0 -37 -14 -40 Z', gTorso);
  fillPath(c, 'M-3.5 -82 L3.5 -82 L2.5 -41 L-2.5 -41 Z', palette.creamWarm);
  strokePath(c, [[-4, -82], [-3, -42]], '#174843', 1.6);
  strokePath(c, [[4, -82], [3, -42]], '#174843', 1.6);

  // Head & hair bun with warm sunlit gradient
  c.save();
  c.translate(0, -96);
  c.fillStyle = palette.hair;
  c.beginPath();
  c.arc(-11 * facing, -5, 6.8, 0, Math.PI * 2);
  c.fill();
  const gHead = c.createRadialGradient(3 * facing, -3, 1, 0, 0, 12);
  gHead.addColorStop(0, '#e5aa7d');
  gHead.addColorStop(0.7, palette.skinLight);
  gHead.addColorStop(1, palette.skin);
  c.fillStyle = gHead;
  c.beginPath();
  c.ellipse(0, 0, 9.5, 11, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = palette.hair;
  c.beginPath();
  c.ellipse(-2 * facing, -6, 10.2, 6.6, -0.15 * facing, 0, Math.PI * 2);
  c.fill();
  strokePath(c, [[-6 * facing, -9], [2 * facing, -10.5]], palette.hairHighlight, 1.6);
  drawFace(c, mood, facing);
  c.restore();

  // Articulated arm with rim highlight
  const [ax, ay] = armTarget;
  const elbowX = ax * 0.48;
  const elbowY = -74 + (ay + 74) * 0.55 + 6;
  strokePath(c, [[4 * facing, -76], [elbowX, elbowY], [ax, ay]], palette.teal, 6.8);
  strokePath(c, [[5 * facing, -77.5], [elbowX + 0.5, elbowY - 1.5], [ax, ay - 1.5]], palette.tealLight, 1.8);
  c.fillStyle = palette.skinLight;
  c.beginPath();
  c.arc(ax, ay, 3.8, 0, Math.PI * 2);
  c.fill();

  c.restore();
  c.restore();
}

/** Expressive sunlit Maya (terracotta striped sweater, dynamic ponytail). */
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
    alpha?: number;
    tint?: string;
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
    alpha = 1,
    tint,
  } = opts;
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, feetY);
  c.scale(scale, scale);

  const hipY = -36 + crouch * 12;
  const kneeBend = crouch * 9;

  // Back & front legs
  strokePath(c, [[-3, hipY], [-7 - stride * 12 + kneeBend * facing, hipY + 18], [-8 - stride * 18, -3]], tint ?? '#213c4a', 7.8);
  strokePath(c, [[4, hipY], [8 + stride * 14 + kneeBend * facing, hipY + 18], [10 + stride * 18, -3]], tint ?? '#355f73', 7.8);
  // Sneakers
  strokePath(c, [[-12 - stride * 18, -2], [-2 - stride * 18, -2]], tint ?? palette.creamWarm, 5.2);
  strokePath(c, [[7 + stride * 18, -2], [18 + stride * 18, -2]], tint ?? palette.creamWarm, 5.2);

  // Shaded sweater torso
  const shoulderY = hipY - 36;
  const gSweater = c.createLinearGradient(-11, shoulderY, 11, hipY);
  gSweater.addColorStop(0, '#b5452e');
  gSweater.addColorStop(0.6, '#d95f44');
  gSweater.addColorStop(1, '#eb7f5e');
  fillPath(c, `M-10.5 ${shoulderY} Q0 ${shoulderY - 4} 10.5 ${shoulderY} L11.5 ${hipY + 3} Q0 ${hipY + 6} -11.5 ${hipY + 3} Z`, tint ?? gSweater);
  if (!tint) {
    strokePath(c, [[-9.5, shoulderY + 14], [9.5, shoulderY + 14]], '#f7dfaa', 3.2);
    strokePath(c, [[-9.5, shoulderY + 20], [9.5, shoulderY + 20]], '#f7dfaa', 1.6);
  }

  // Head + dynamic sunlit ponytail
  c.save();
  c.translate(0, shoulderY - 12);
  c.save();
  c.translate(-8 * facing, -4);
  c.rotate(ponytailAngle);
  strokePath(c, [[0, 0], [-7 * facing, 4], [-12 * facing, 11.5]], tint ?? palette.hair, 5.2);
  c.restore();

  if (tint) {
    c.fillStyle = tint;
  } else {
    const gHead = c.createRadialGradient(2.5 * facing, -2, 1, 0, 0, 11);
    gHead.addColorStop(0, '#d89065');
    gHead.addColorStop(1, palette.skin);
    c.fillStyle = gHead;
  }
  c.beginPath();
  c.ellipse(0, 0, 8.8, 10, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = tint ?? palette.hair;
  c.beginPath();
  c.ellipse(-1.5 * facing, -5.5, 9.2, 6, -0.15 * facing, 0, Math.PI * 2);
  c.fill();
  if (!tint) drawFace(c, mood, facing);
  c.restore();

  // Arms
  const armColor = tint ?? '#d95f44';
  if (armMode === 'balance') {
    strokePath(c, [[-6, shoulderY + 5], [-18, shoulderY + 10], [-25, shoulderY + 2]], armColor, 5.5);
    strokePath(c, [[6, shoulderY + 5], [18, shoulderY + 2], [26, shoulderY - 6]], armColor, 5.5);
  } else if (armMode === 'watch') {
    strokePath(c, [[4 * facing, shoulderY + 6], [14 * facing, shoulderY + 16], [19 * facing, shoulderY + 8]], armColor, 5.5);
    if (!tint) {
      c.fillStyle = palette.goldBright;
      c.beginPath();
      c.arc(18.5 * facing, shoulderY + 8.5, 3, 0, Math.PI * 2);
      c.fill();
    }
  } else {
    strokePath(c, [[5 * facing, shoulderY + 6], [11 * facing, shoulderY + 18], [15 * facing, shoulderY + 26]], armColor, 5.5);
  }

  c.restore();
}

/** Expressive sunlit Sam (jersey #7, athletic shorts, curly hair). Supports ghost tint for Edgerton stroboscopic trails! */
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
    alpha?: number;
    tint?: string;
  } = {},
) {
  const {
    mood = 'neutral',
    crouch = 0,
    airborne = 0,
    lean = 0,
    scale = 1,
    showShadow = true,
    alpha = 1,
    tint,
  } = opts;
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, feetY);
  c.scale(scale, scale);
  if (showShadow && !tint) contactShadow(c, 0, 2, 23, 4.5, 0.34);

  const hipY = -36 + crouch * 11;
  if (airborne > 0.05) {
    strokePath(c, [[-3, hipY], [-14 * airborne - 3, hipY + 14], [-22 * airborne - 4, hipY + 24]], tint ?? palette.skinShadow, 8);
    strokePath(c, [[4, hipY], [14 * airborne + 6, hipY + 11], [22 * airborne + 8, hipY + 22]], tint ?? palette.skin, 8);
    strokePath(c, [[-25 * airborne - 4, hipY + 24], [-17 * airborne - 2, hipY + 24]], tint ?? '#234b43', 5);
    strokePath(c, [[19 * airborne + 6, hipY + 22], [29 * airborne + 10, hipY + 22]], tint ?? '#234b43', 5);
  } else {
    const kb = crouch * 10;
    strokePath(c, [[-5, hipY], [-8 + kb, hipY + 17], [-9, -3]], tint ?? palette.skinShadow, 8);
    strokePath(c, [[6, hipY], [9 + kb, hipY + 17], [10, -3]], tint ?? palette.skin, 8);
    fillPath(c, 'M-15 -5 Q-9 -8 -2 -4 L0 0 H-16 Z', tint ?? '#234b43');
    fillPath(c, 'M4 -5 Q11 -8 18 -4 L20 0 H3 Z', tint ?? '#234b43');
    if (!tint) {
      strokePath(c, [[-15, -0.5], [-1, -0.5]], palette.creamWarm, 1.8);
      strokePath(c, [[4, -0.5], [19, -0.5]], palette.creamWarm, 1.8);
    }
  }

  c.save();
  c.translate(0, hipY);
  c.rotate(lean);

  // Shorts
  fillPath(c, 'M-12 -4 Q0 -7 12 -4 L13 10 L1 11 L0 4 L-1 11 L-13 10 Z', tint ?? '#234b45');
  // Shaded jersey #7
  if (tint) {
    fillPath(c, 'M-11 -38 Q0 -42 11 -38 L10 -3 Q0 0 -11 -3 Z', tint);
  } else {
    const gJersey = c.createLinearGradient(-11, -38, 11, -3);
    gJersey.addColorStop(0, '#b54c28');
    gJersey.addColorStop(0.65, palette.coral);
    gJersey.addColorStop(1, '#eb8454');
    fillPath(c, 'M-11 -38 Q0 -42 11 -38 L10 -3 Q0 0 -11 -3 Z', gJersey);
    c.fillStyle = '#f8e6b8';
    c.font = 'bold 10px Georgia, serif';
    c.fillText('7', -3, -18);
  }

  // Head
  c.save();
  c.translate(0, -50);
  if (tint) {
    c.fillStyle = tint;
  } else {
    const gHead = c.createRadialGradient(3, -2, 1, 0, 0, 11);
    gHead.addColorStop(0, '#d89065');
    gHead.addColorStop(1, palette.skin);
    c.fillStyle = gHead;
  }
  c.beginPath();
  c.ellipse(0, 0, 9, 10.5, 0, 0, Math.PI * 2);
  c.fill();
  fillPath(c, 'M-9 -4 Q-13 -11 -7 -15 Q-4 -19 1 -16 Q5 -20 9 -15 Q13 -15 11 -9 Q9 -4 4 -6 L-2 -7 -5 0 Z', tint ?? palette.hair);
  if (!tint) drawFace(c, mood, 1);
  c.restore();

  // Arms
  if (airborne > 0.05) {
    strokePath(c, [[-6, -33], [-16 * airborne - 6, -24], [-22 * airborne - 8, -32]], tint ?? palette.skinShadow, 5.5);
    strokePath(c, [[7, -33], [17 * airborne + 8, -28], [26 * airborne + 10, -38]], tint ?? palette.skinLight, 5.5);
  } else {
    strokePath(c, [[7, -33], [12, -20], [11, -8]], tint ?? palette.skinLight, 5.5);
  }

  c.restore();
  c.restore();
}

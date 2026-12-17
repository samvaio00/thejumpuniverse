export const c = 299792458,
  radius = 6371000,
  gm = 3.986004418e14;
export const examples = [
  {
    name: 'Starship',
    kind: 'motion',
    unit: '% of light speed',
    value: 80,
    min: 0,
    max: 99.9999,
    step: 0.0001,
    label: 'Speed',
    days: 365,
    actor: 'Traveller',
  },
  {
    name: 'Fast train',
    kind: 'motion',
    unit: 'km/h',
    value: 300,
    min: 0,
    max: 600,
    step: 1,
    label: 'Speed',
    days: 1,
    actor: 'Passenger',
  },
  {
    name: 'Upstairs',
    kind: 'height',
    unit: 'm',
    value: 30,
    min: 0,
    max: 500,
    step: 1,
    label: 'Height',
    days: 1,
    actor: 'Upstairs',
  },
  {
    name: 'Mountain',
    kind: 'height',
    unit: 'm',
    value: 3000,
    min: 0,
    max: 9000,
    step: 10,
    label: 'Elevation',
    days: 1,
    actor: 'Summit',
  },
  {
    name: 'Space station',
    kind: 'orbit',
    unit: 'km',
    value: 400,
    min: 200,
    max: 40000,
    step: 1,
    label: 'Orbit altitude',
    days: 1,
    actor: 'Astronaut',
  },
  {
    name: 'GPS satellite',
    kind: 'orbit',
    unit: 'km',
    value: 20200,
    min: 200,
    max: 40000,
    step: 1,
    label: 'Orbit altitude',
    days: 1,
    actor: 'Satellite',
  },
] as const;
export const neat = (n: number) => String(Number(n.toPrecision(6)));
// Work with rate differences throughout. Subtracting two clock readings loses the train and stair effects.
export function clocks(i: number, x: number, days: number) {
  const ex = examples[i];
  if (!ex || !Number.isFinite(x) || x < ex.min || x > ex.max || !(days >= 0.001 && days <= 36500))
    throw RangeError('Clock settings out of range');
  const h = ex.kind === 'motion' ? 0 : x * (ex.kind === 'orbit' ? 1000 : 1),
    r = radius + h;
  const beta = ex.kind === 'motion' ? (i === 0 ? x / 100 : x / (3.6 * c)) : 0;
  const k = gm / (c * c),
    ground = 1 - (2 * k) / radius;
  const up = (2 * k * h) / (r * radius * ground);
  const relative = ex.kind === 'orbit' ? (k * ((2 * h) / radius - 1)) / (r * ground) : up - beta * beta;
  const gravity = up / (Math.sqrt(1 + up) + 1),
    delta = relative / (Math.sqrt(1 + relative) + 1);
  const rate = Math.sqrt(1 + relative),
    seconds = days * 86400;
  return {
    seconds,
    delta: delta * seconds,
    motion: (delta - gravity) * seconds,
    gravity: gravity * seconds,
    rate,
    velocity: ex.kind === 'orbit' ? Math.sqrt(gm / r) : beta * c,
    period: 2 * Math.PI * Math.sqrt(r ** 3 / gm) * Math.sqrt(ground),
  };
}
export function interval(seconds: number) {
  const s = Math.abs(seconds);
  if (s === 0) return '0 s';
  for (const [scale, label] of [
    [86400, 'days'],
    [3600, 'h'],
    [60, 'min'],
    [1, 's'],
    [1e-3, 'ms'],
    [1e-6, 'µs'],
    [1e-9, 'ns'],
    [1e-12, 'ps'],
  ] as const) {
    if (s >= scale * (1 - 1e-10) || label === 'ps')
      return neat(s / scale) + ' ' + (label === 'days' && neat(s / scale) === '1' ? 'day' : label);
  }
  return '';
}
export const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + interval(n);
export function paceSplits(distance: number, seconds: number) {
  if (
    !Number.isFinite(distance) ||
    distance < 0.01 ||
    distance > 200 ||
    !Number.isFinite(seconds) ||
    seconds < 1 ||
    seconds > 604800
  )
    throw RangeError();
  return Array.from({ length: Math.ceil(distance) }, (_, i) => {
    const mark = Math.min(i + 1, distance);
    return { mark, time: Math.round((seconds * mark) / distance) };
  });
}
export function checkpoint(distance: number, target: number, covered: number, elapsed: number) {
  if (![distance, target, covered, elapsed].every(Number.isFinite) ||
      distance < 0.01 || distance > 200 || target < 1 || target > 604800 ||
      covered <= 0 || covered >= distance || elapsed <= 0 || elapsed >= target) return null;
  const remaining = distance - covered;
  const budget = target - elapsed;
  return { remaining, budget, pace: budget / remaining, gap: elapsed - target * (covered / distance) };
}
export function duration(n: number) {
  const t = Math.round(n);
  return [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60]
    .map((k) => String(k).padStart(2, '0'))
    .join(':');
}
export function tempo(taps: number[]) {
  const gaps = taps
    .slice(1)
    .map((v, i) => v - taps[i])
    .sort((a, b) => a - b);
  if (!gaps.length) return null;
  const ms = (gaps[Math.floor(gaps.length / 2)] + gaps[Math.floor((gaps.length - 1) / 2)]) / 2;
  return Math.round(60000 / ms);
}

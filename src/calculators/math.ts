export type Mode = 'wavelength' | 'frequency' | 'free-fall' | 'speed-of-sound';
type Field = [string, string, number, number];
type Scheme = { fields: [Field, Field]; presets: [string, number, number][] };
export const schemes: Record<Mode, Scheme> = {
  wavelength: {
    fields: [
      ['Frequency', 'Hz', 0.01, 1000000],
      ['Wave speed', 'm/s', 1, 10000],
    ],
    presets: [
      ['Concert A', 440, 343],
      ['A in water', 440, 1480],
      ['Bass note', 110, 343],
    ],
  },
  frequency: {
    fields: [
      ['Wavelength', 'm', 0.0001, 10000],
      ['Wave speed', 'm/s', 1, 10000],
    ],
    presets: [
      ['One metre', 1, 343],
      ['In water', 1, 1480],
      ['Bass wave', 3.12, 343],
    ],
  },
  'free-fall': {
    fields: [
      ['Drop height', 'm', 0.01, 1000],
      ['Gravity', 'm/s²', 0.1, 30],
    ],
    presets: [
      ['Earth', 10, 9.81],
      ['Moon', 10, 1.62],
      ['Mars', 10, 3.71],
    ],
  },
  'speed-of-sound': {
    fields: [
      ['Air temperature', '°C', -50, 50],
      ['Distance', 'm', 0.01, 10000],
    ],
    presets: [
      ['Concert hall', 20, 34.3],
      ['Frozen lake', -10, 250],
      ['Summer stage', 35, 68.6],
    ],
  },
};
export const fmt = (x: number) => String(Number(x.toPrecision(5)));
export const units = (unit: string, us: boolean) =>
  us ? ({ m: 'ft', '°C': '°F' } as Record<string, string>)[unit] || unit : unit;
export function convert(value: number, unit: string, us: boolean, back = false) {
  if (!us) return value;
  if (unit === 'm') return back ? value * 0.3048 : value / 0.3048;
  if (unit === '°C') return back ? ((value - 32) * 5) / 9 : value * 1.8 + 32;
  return value;
}
export function read(mode: Mode, values: string[], us: boolean) {
  const pair = schemes[mode].fields.map(([, unit, min, max], i) => {
    const v = convert(Number(values[i]), unit, us, true);
    return values[i]?.trim() &&
      Number.isFinite(v) &&
      v >= min - Math.abs(min) * 1e-7 &&
      v <= max + Math.abs(max) * 1e-7
      ? Math.min(max, Math.max(min, v))
      : NaN;
  });
  return pair.every(Number.isFinite) ? pair : null;
}
export function calc(mode: Mode, x: number, y: number) {
  const n = fmt;
  if (mode === 'free-fall') {
    const t = Math.sqrt((2 * x) / y),
      v = t * y;
    return {
      main: 'Time to land',
      value: t,
      unit: 's',
      details: [
        ['Speed at contact', n(v) + ' m/s · ' + n(v / 0.44704) + ' mph'],
        ['Time vs Earth', n(Math.sqrt(9.81 / y)) + '×'],
      ],
      work:
        '√(2 × ' +
        n(x) +
        ' / ' +
        n(y) +
        ') ≈ ' +
        n(t) +
        ' s. Multiply by ' +
        n(y) +
        ' m/s² for the final speed.',
      axis: 'Time (s)',
      end: t,
      curve: (f: number) => f * f,
      caption: 'Distance fallen (m)',
      level: x,
    };
  }
  if (mode === 'speed-of-sound') {
    const c = 343 * Math.sqrt((273.15 + x) / 293.15),
      delay = (1000 * y) / c;
    return {
      main: 'Sound speed',
      value: c,
      unit: 'm/s',
      details: [
        ['One way', n(delay) + ' ms'],
        ['Echo returns', n(2 * delay) + ' ms'],
        ['Speed in mph', n(c / 0.44704)],
      ],
      work: n(y) + ' m / ' + n(c) + ' m/s ≈ ' + n(delay) + ' ms. The echo travels twice as far.',
      axis: 'Time (ms)',
      end: 2 * delay,
      curve: (f: number) => 1 - Math.abs(1 - 2 * f),
      caption: 'Pulse distance from source (m)',
      level: y,
    };
  }
  const wave = mode === 'wavelength',
    lambda = wave ? y / x : x,
    f = wave ? x : y / x;
  return {
    main: wave ? 'Wavelength' : 'Frequency',
    value: y / x,
    unit: wave ? 'm' : 'Hz',
    details: [
      [wave ? 'In feet' : 'Wavelength', wave ? n(lambda / 0.3048) + ' ft' : n(lambda) + ' m'],
      ['Cycle time', n(1000 / f) + ' ms'],
    ],
    work:
      n(y) +
      ' m/s ÷ ' +
      n(x) +
      (wave ? ' Hz' : ' m') +
      ' ≈ ' +
      n(y / x) +
      (wave ? ' m' : ' Hz') +
      '. One cycle takes 1 / ' +
      n(f) +
      ' seconds.',
    axis: 'Distance (m)',
    end: 2 * lambda,
    curve: (v: number) => 0.5 + 0.5 * Math.cos(4 * Math.PI * v),
    caption: 'Relative pressure',
    level: 1,
  };
}

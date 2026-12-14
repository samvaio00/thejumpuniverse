import { test, expect } from 'vitest';
import { calc, read, convert, schemes, type Mode } from './math';
test('wave relations invert and the plot captures a trough and crest', () => {
  const wave = calc('wavelength', 440, 343);
  expect(wave.value).toBeCloseTo(0.77954545, 7);
  expect(calc('frequency', wave.value, 343).value).toBeCloseTo(440);
  expect(wave.curve(0.25)).toBe(0);
  expect(wave.curve(0.5)).toBe(1);
  expect(calc('wavelength', 440, 1480).value).toBeCloseTo(3.363636, 5);
});
test('drop from rest, constant acceleration and Earth multiple', () => {
  const drop = calc('free-fall', 4.905, 9.81);
  expect(drop.value).toBe(1);
  expect(drop.curve(0.5)).toBe(0.25);
  expect(calc('free-fall', 19.62, 9.81).value).toBe(2);
  expect(calc('free-fall', 10, 1.62).value).toBeCloseTo(3.51364, 4);
});
test('temperature, delay and return pulse', () => {
  const room = calc('speed-of-sound', 20, 34.3);
  expect(room.value).toBe(343);
  expect(room.end).toBeCloseTo(200);
  expect(room.curve(0.5)).toBe(1);
  expect(room.curve(1)).toBe(0);
  expect(calc('speed-of-sound', 0, 100).value).toBeCloseTo(331.1, 0);
  expect(read('speed-of-sound', ['68', '100'], true)).toEqual([20, 30.48]);
});
test('validate display bounds, US conversion and invalid data', () => {
  for (const mode of Object.keys(schemes) as Mode[]) {
    const fields = schemes[mode].fields;
    for (const i of [2, 3] as const) {
      const v = fields.map((field) => String(Number(convert(field[i], field[1], true).toPrecision(8))));
      expect(read(mode, v, true)).not.toBeNull();
    }
    for (const invalid of ['', 'NaN', 'Infinity', '1e40', '-80'])
      expect(read(mode, [invalid, '1'], false)).toBeNull();
  }
  expect(read('wavelength', ['0', '343'], false)).toBeNull();
  expect(read('free-fall', ['10', '0'], false)).toBeNull();
});

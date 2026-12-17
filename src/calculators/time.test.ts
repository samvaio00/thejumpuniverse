import { expect, test } from 'vitest';
import { clocks, tempo, paceSplits, duration, interval, checkpoint } from './time';
test('checkpoint uses the remaining distance and the actual elapsed time', () => {
  expect(checkpoint(5, 1500, 2, 630)).toEqual({ remaining: 3, budget: 870, pace: 290, gap: 30 });
  expect(checkpoint(5, 1500, 2, 570)?.pace).toBe(310);
  expect(checkpoint(5, 1500, 2.5, 750)?.gap).toBe(0);
  expect(checkpoint(5 / 1.609344, 1500, 2 / 1.609344, 630)?.pace).toBeCloseTo(290 * 1.609344, 8);
  for (const [mark, time] of [[0, 30], [5, 300], [6, 30], [1, 0], [1, 1500], [2, 1600], [NaN, 60]])
    expect(checkpoint(5, 1500, mark, time)).toBeNull();
});
test('motion and length ratios, including train precision', () => {
  expect(clocks(0, 0, 1).delta).toBe(0);
  expect(clocks(0, 80, 10).rate).toBeCloseTo(0.6, 10);
  expect(clocks(0, 80, 10).delta).toBeCloseTo(-345600, 7);
  expect(clocks(0, 99.9999, 1).rate).toBeCloseTo(0.0014142132, 9);
  expect(clocks(1, 300, 1).delta * 1e9).toBeCloseTo(-3.33795, 4);
  expect(() => clocks(0, 100, 1)).toThrow();
  expect(() => clocks(4, 100, 1)).toThrow();
});
test('static clock gains agree with near-ground gh/c² and increase with elevation', () => {
  expect(clocks(2, 0, 1).delta).toBe(0);
  expect(clocks(2, 30, 1).delta * 1e12).toBeCloseTo(283.214, 2);
  expect(clocks(3, 3000, 1).delta * 1e9).toBeCloseTo(28.308, 3);
  expect(interval(clocks(2, 30, 1).delta)).toContain('ps');
});
test('orbital crossover, motion and gravity components', () => {
  const gps = clocks(5, 20200, 1);
  expect(clocks(4, 400, 1).delta * 1e6).toBeCloseTo(-24.743, 3);
  expect(clocks(4, 3185.5, 1).delta).toBe(0);
  expect(gps.delta * 1e6).toBeCloseTo(38.51357, 4);
  expect(gps.gravity * 1e6).toBeCloseTo(45.7242, 3);
  expect(gps.motion * 1e6).toBeCloseTo(-7.2106, 3);
  expect(gps.period / 3600).toBeCloseTo(11.97, 1);
  expect(clocks(5, 20200, 2).delta).toBe(2 * gps.delta);
});
test('partial distance and tempo outlier', () => {
  expect(paceSplits(5, 1500)[2]).toEqual({ mark: 3, time: 900 });
  expect(paceSplits(21.0975, 7200).at(-1)).toEqual({ mark: 21.0975, time: 7200 });
  expect(duration(7201)).toBe('02:00:01');
  expect(tempo([0, 500, 1000, 1900, 2400])).toBe(120);
  expect(tempo([20])).toBeNull();
});

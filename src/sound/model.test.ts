import { test, expect } from 'vitest';
import { scenes, cinema, fromDays } from './model';
import catalog from '../../config/articles.json';
test('catalog matches the ten sound experiments', () =>
  expect(catalog.articles.find((a) => a.slug === 'speed-of-sound')?.sceneIds).toEqual(
    scenes.map((s) => s.id),
  ));
const target = [0, 34.3, 1, 343, 1, 343, 0, 0, 3, 300];
for (const [speed, expected] of [
  [171.5, [200, 68.6, 2, 365.640264, 0.5, 171.5, 25, 2, 6, 618.575851]],
  [257.25, [66.666667, 45.733333, 4 / 3, 350.228662, 0.75, 257.25, 12.5, 1, 4, 404.044489]],
  [343, target],
  [514.5, [-66.666667, 22.866667, 2 / 3, 336.063701, 1.5, 514.5, -25, 1, 2, 198.017839]],
] as const)
  test('numerical readings at ' + speed, () =>
    scenes.forEach((s, i) => expect(s.run(speed).y, s.id).toBeCloseTo(expected[i], 4)),
  );
test('all dial stops return to target, including phase wraps and zero errors', () => {
  for (let c = 171.5; c <= 514.5; c += 0.5) {
    scenes.forEach((s, i) => {
      const a = s.run(c, true);
      expect(a.y, s.id).toBeCloseTo(target[i], 8);
      expect(a.u).toBeGreaterThanOrEqual(0);
    });
    expect(Math.abs(cinema(c, Math.round(68600 / c)))).toBeLessThanOrEqual(0.500001);
  }
});
test('wave speed scaling, reversal and daily puzzle reachability', () => {
  for (let i = 0; i < 451; i++) {
    const { distance, delay } = fromDays(i);
    const c = (distance * 1000) / delay;
    expect(c).toBeGreaterThanOrEqual(171.5);
    expect(c).toBeLessThanOrEqual(514.5);
    expect(Math.abs((distance * 1000) / (Math.round(c * 2) / 2) - delay)).toBeLessThan(1);
  }
  expect(scenes[2].run(200).y).toBeGreaterThan(scenes[2].run(300).y);
  expect(scenes[4].run(400).y).toBe(2 * scenes[4].run(200).y);
  expect(scenes[6].run(343).y).toBe(0);
  expect(scenes[6].run(344).y).toBeLessThan(0);
});

test('arrival, turn and catch coincide with physical markers in each intervention', () => {
  for (const c of [171.5, 257.5, 343, 514.5]) {
    for (const adjusted of [false, true]) {
      const cue = scenes[0].run(c, adjusted);
      const arrival = 0.4 + cue.y / 1000;
      expect((arrival - (0.4 - cue.u / 1000)) * c).toBeCloseTo(68.6, 8);
      const echo = scenes[1].run(c, adjusted);
      expect((echo.y / echo.u) * c).toBeCloseTo(34.3, 8);
      const horn = scenes[3].run(c, adjusted);
      // Time difference between two arrivals from sources one period apart.
      expect(1 / horn.u + (50 - 20 / horn.u) / c - 50 / c).toBeCloseTo(1 / horn.y, 10);
      const ferry = scenes[9].run(c, adjusted);
      expect((c * ferry.y) / 1000).toBeCloseTo(ferry.u + (10 * ferry.y) / 1000, 8);
    }
  }
});

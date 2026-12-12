import { expect, test } from 'vitest';
import { scenes } from './scenes';
import { explain, calculation, readGravity } from './reading';
import { pourState } from './pour';

test('shared values are finite, bounded and quantized', () => {
  for (const value of [null, '', '14.72', '4.89', 'Infinity', 'abc']) expect(readGravity(value)).toBe(6.5);
  expect(readGravity('7.868')).toBe(7.87);
});
test.each(scenes)('$id readings and calculations cover the full dial', (scene) => {
  for (const g of [4.9, 6.5, 7.87, 9.81, 14.71]) {
    expect(explain(scene, g)).toBeTruthy();
    expect(calculation(scene, g)).not.toMatch(/undefined|NaN|Infinity/);
  }
});
test('coffee effects cannot start until the front reaches its receiving surface', () => {
  const coffee = scenes.find((s) => s.id === 'coffee')!;
  for (const g of [4.9, 6.5, 9.81, 14.71])
    for (const adjusted of [false, true]) {
      const trial = coffee.trial(g, adjusted);
      const caught = adjusted || g === 9.81;
      const time = Math.sqrt((2 * (caught ? 0.22 : 0.276)) / g);
      const state = pourState(trial, time);
      expect(state.caught).toBe(caught);
      expect(state.age).toBeCloseTo(0, 12);
      expect(pourState(trial, time - 0.001).age).toBeLessThan(0);
      expect(state.point(time)[1]).toBeCloseTo(caught ? 216.8 : 263.84, 8);
      expect(state.point(trial.duration)[0] - state.center).toBeCloseTo(trial.measure * 8.4);
    }
});

import { daily } from './daily';
test('daily challenges rotate, fit dial steps and give the correct feedback', () => {
  const ids = new Set();
  for (let day = 20800; day < 21165; day++) {
    const q = daily(day);
    if (day < 20810) ids.add(q.scene.id);
    expect(q.solution).toBe(readGravity(String(q.solution)));
    expect(q.evaluate(q.solution).close).toBe(true);
    expect(q.evaluate(4.9).direction).toContain('more');
    expect(q.evaluate(14.71).direction).toContain('less');
    expect(q.target).not.toMatch(/NaN|undefined/);
  }
  expect(ids.size).toBe(10);
});

import { solvedWeek } from './daily';
test('last seven UTC days migrate, drop stale results and count repeat solves once', () => {
  expect(solvedWeek('21000',21001)).toEqual([21000]);
  expect(solvedWeek('20993,20994,21000,21000,21001,invalid',21000)).toEqual([20994,21000]);
  expect(solvedWeek(null,21000)).toEqual([]);
});

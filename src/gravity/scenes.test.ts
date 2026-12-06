import { describe, expect, it } from 'vitest';
import { earthGravity, gravityBounds, scenes } from './scenes';

describe('gravity article', () => {
  it('defines exactly ten unique scenes', () => {
    expect(scenes).toHaveLength(10);
    expect(new Set(scenes.map(scene => scene.id)).size).toBe(10);
  });

  it.each(scenes)('$id restores its stated Earth outcome', scene => {
    const baseline = scene.trial(earthGravity, false);
    expect(scene.trial(earthGravity, true).setup).toBe(baseline.setup);
    for (const g of [gravityBounds.min, 6.5, 9.81, 12.4, gravityBounds.max]) {
      const usual = scene.trial(g, false);
      const adapted = scene.trial(g, true);
      expect(usual.setup).toBe(baseline.setup);
      expect(adapted.measure).toBeCloseTo(baseline.measure, 8);
      if (g !== earthGravity) expect(usual.measure).not.toBeCloseTo(baseline.measure, 4);
      for (const trial of [usual, adapted]) {
        expect(trial.duration).toBeGreaterThanOrEqual(0);
        for (const t of [0, trial.duration / 2, trial.duration]) {
          const { x, y } = trial.sample(t);
          expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
        }
      }
    }
  });

  it('flips the door threshold and verifies the direction of the usual outcomes', () => {
    const usual = Object.fromEntries(scenes.map(scene => [
      scene.id, scene.trial(gravityBounds.min, false).measure,
    ]));
    expect(usual.shot).toBeGreaterThan(0);
    expect(usual.coffee).toBeGreaterThan(0);
    expect(usual.swing).toBeGreaterThan(2 * Math.PI * Math.sqrt(2 / earthGravity));
    expect(usual.step).toBeLessThan(Math.sqrt(2 * earthGravity * .24));
    expect(usual.bike).toBeGreaterThan(0);
    expect(usual.scale).toBeLessThan(64);
    expect(usual.spring).toBeLessThan(100 * 3 * earthGravity / 140);
    expect(usual.jump).toBeGreaterThan(16 * Math.sin(70 * Math.PI / 180) / earthGravity);
    expect(usual.tap).toBeGreaterThan(.00025 / (.000018 * Math.sqrt(2 * earthGravity * .65)));
    expect(usual.door).toBeLessThan(0);
  });
});

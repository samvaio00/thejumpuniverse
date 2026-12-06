import { describe, expect, it } from 'vitest';
import { court, earthGravity, gravityBounds, shot } from './basketball';

describe('basketball projectile model', () => {
  it('matches both shots at Earth gravity and crosses the rim descending', () => {
    const usual = shot(earthGravity, false);
    const adjusted = shot(earthGravity, true);
    expect(usual.speed).toBe(adjusted.speed);
    expect(usual.rimOffset).toBeCloseTo(0);
    expect(usual.rimVerticalSpeed).toBeLessThan(0);
  });

  it.each([gravityBounds.min, 7.25, earthGravity, 11.31, gravityBounds.max])(
    'adapts only release speed to reach the rim at %s m/s²',
    gravity => {
      const usual = shot(gravity, false);
      const adjusted = shot(gravity, true);
      expect(usual.speed).toBe(shot(earthGravity, false).speed);
      expect(adjusted.position(0)).toEqual({ x: 0, y: court.releaseHeight });
      expect(adjusted.position(adjusted.rimTime).x).toBeCloseTo(court.rimDistance);
      expect(adjusted.rimOffset).toBeCloseTo(0);
      expect(adjusted.rimVerticalSpeed).toBeLessThan(0);
      expect(adjusted.position(adjusted.groundTime).y).toBeCloseTo(0);
    },
  );

  it('puts the usual shot higher in weaker gravity and lower in stronger gravity', () => {
    expect(shot(gravityBounds.min, false).rimOffset).toBeGreaterThan(0);
    expect(shot(gravityBounds.max, false).rimOffset).toBeLessThan(0);
  });
});

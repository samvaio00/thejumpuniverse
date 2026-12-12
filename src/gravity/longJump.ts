import type { Trial } from './scenes';

export const jumpPreparation = 0.42;
export const jumpRate = 0.62;
export const board = 70;
export const scale = 92;
export const hipHeight = 176;
export function longJump(g: number, speed: number): Trial {
  const angle = (35 * Math.PI) / 180;
  const vx = speed * Math.cos(angle);
  const vy = speed * Math.sin(angle);
  const duration = (2 * vy) / g;
  return {
    duration,
    measure: vx * duration,
    setup: speed.toFixed(2) + ' m/s takeoff',
    sample(t) {
      const time = Math.max(0, Math.min(t, duration));
      return { x: vx * time, y: (vy - (g * time) / 2) * time };
    },
  };
}

const unit = (v: number) => Math.max(0, Math.min(1, v));
function smooth(v: number) {
  const t = unit(v);
  return t * t * (3 - 2 * t);
}

// The hip is the equal-height projectile reference. The wind-up and recovery
// are illustrative and happen outside the measured flight interval.
export function jumpPose(trial: Trial, seconds: number) {
  const t = seconds - jumpPreparation;
  const after = Math.max(0, t - trial.duration);
  const u = unit(t / trial.duration);
  const load = smooth(seconds / 0.26) * (1 - smooth((seconds - 0.26) / 0.16));
  const absorb = smooth(after / 0.13) * (1 - smooth((after - 0.13) / 0.39));
  const reach = smooth((seconds - 0.26) / 0.16) * (1 - smooth(u / 0.65));
  const tuck = Math.sin(Math.PI * u) ** 2;
  const settle = smooth(after / 0.57);
  const { x, y } = trial.sample(t);
  return {
    x: board + x * scale,
    y: hipHeight - y * scale + 22 * load + 31 * absorb,
    load,
    absorb,
    reach,
    tuck,
    settle,
    after,
    u,
    t,
    lean: 0.09 + 0.63 * load - 0.15 * reach - 0.32 * tuck + 0.72 * absorb,
  };
}

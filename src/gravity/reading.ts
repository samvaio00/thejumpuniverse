import { earthGravity, gravityBounds, type GravityScene } from './scenes';

export function readGravity(value: string | null) {
  const g = Number(value);
  return Number.isFinite(g) && g >= gravityBounds.min && g <= gravityBounds.max ? Math.round(g * 100) / 100 : 6.5;
}

export function explain(scene: GravityScene, g: number) {
  const trial = scene.trial(g, false);
  const a = trial.measure;
  const b = scene.trial(earthGravity, false).measure;
  const delta = Math.abs(a - b).toFixed(2);
  const higher = g > earthGravity;
  if (g === earthGravity) return 'Both sides match. At Earth gravity there’s nothing to correct.';
  switch (scene.id) {
    case 'coffee':
      return `The stream lands ${delta} cm ${higher ? 'short of' : 'past'} center. Slide the cup ${higher ? 'toward' : 'away from'} the spout by that much.`;
    case 'shot':
      return `The ball crosses the hoop plane ${delta} m ${higher ? 'below' : 'above'} the rim. Sam needs a ${higher ? 'faster' : 'slower'} release.`;
    case 'swing':
      return `Each trip takes ${delta} s ${higher ? 'less' : 'longer'}. ${higher ? 'Longer' : 'Shorter'} chains bring back Maya’s rhythm.`;
    case 'step':
      return `Maya lands ${delta} m/s ${higher ? 'faster' : 'slower'}. The model ends at contact, before her knees bend.`;
    case 'bike':
      return `Jo stops ${delta} m ${higher ? 'short of' : 'past'} the line. Start braking ${higher ? 'closer to' : 'farther from'} it.`;
    case 'scale':
      return `Sam still has a mass of 64 kg. His weight is now ${(64 * g).toFixed(1)} N. Only the dial needs recalibration.`;
    case 'spring':
      return `The bag hangs ${delta} cm ${higher ? 'lower' : 'higher'}. A ${higher ? 'stiffer' : 'softer'} spring restores the clearance.`;
    case 'jump':
      return `Sam lands ${delta} m ${higher ? 'short of' : 'beyond'} the mark. Keep the angle and ${higher ? 'increase' : 'reduce'} takeoff speed.`;
    case 'tap':
      return `The glass fills ${delta} s ${higher ? 'sooner' : 'later'}. ${higher ? 'Lower' : 'Raise'} the tank to match Earth’s flow.`;
    case 'door':
      return Math.abs(a) < 0.00055
        ? 'Within one dial step of balance. The two torques nearly cancel.'
        : a > 0
          ? 'The counterweight wins. The door tends to close.'
          : 'The spring wins. The door tends to open.';
  }
}

export function calculation(scene: GravityScene, g: number) {
  const n = g.toFixed(2);
  const t = scene.trial(g, false);
  const formula = {
    coffee: `0.65 × √(0.44 / ${n}) = ${(t.sample(t.duration).x * 100).toFixed(2)} cm from the spout. Subtract the Earth distance of 13.77 cm. Offset`,
    shot: `2.10 + 4 tan(50°) − ${n} × ${t.duration.toFixed(4)}² / 2 − 3.05`,
    swing: `2π √(2 / ${n})`,
    step: `√(2 × ${n} × 0.24)`,
    bike: `25 / (1.2 × ${n}) − 25 / (1.2 × 9.81)`,
    scale: `64 × ${n} / 9.81`,
    spring: `100 × 3 × ${n} / 140`,
    jump: `16 × sin(70°) / ${n}`,
    tap: `0.00025 / (0.000018 × √(1.30 × ${n}))`,
    door: `1.2 × ${n} × 0.09 − 0.85`,
  };
  return formula[scene.id] + ' ≈ ' + Number(t.measure.toFixed(3)) + ' ' + scene.unit;
}

import { scenes, gravityBounds } from './scenes';

const goals = [
  ['coffee', 'Where does the coffee land?', 'cm from center', 'A longer fall carries the stream farther.'],
  [
    'scale',
    'What does Sam’s Earth scale read?',
    'kg on the dial',
    'Mass stays at 64 kg. Weight changes in direct proportion to gravity.',
  ],
  ['swing', 'Can you set Maya’s rhythm?', 's per round trip', 'A stronger pull shortens the period.'],
  ['bike', 'Where does Jo stop?', 'm from the line', 'With more grip available, Jo can stop sooner.'],
  ['tap', 'Can you time the glass?', 's to fill 250 mL', 'A stronger pull drives water out faster.'],
  ['jump', 'Can Sam reach the mark?', 'm to landing', 'Leave Sam in the air longer to carry him farther.'],
  [
    'door',
    'Can you tune the cupboard?',
    'N·m of net torque',
    'Increasing gravity strengthens the counterweight.',
  ],
  ['shot', 'Can you place the ball?', 'm from rim height', 'A stronger pull bends the path downward.'],
  [
    'step',
    'How fast does Maya land?',
    'm/s at contact',
    'Landing speed scales with the square root of gravity.',
  ],
  [
    'spring',
    'How far does the bag drop?',
    'cm of spring extension',
    'A heavier load stretches the same spring farther.',
  ],
] as const;

export const today = () => Math.floor(Date.now() / 86400000);
export function daily(day: number) {
  const [id, title, unit, hint] = goals[day % goals.length];
  const scene = scenes.find((s) => s.id === id)!;
  // Rotate through different parts of the dial on successive appearances.
  const hundredths = 525 + ((day * 137 + Math.floor(day / 10) * 37) % 920);
  const solution = hundredths / 100;
  const read = (g: number) => scene.trial(g, false).measure;
  const endpoints = [read(gravityBounds.min), read(gravityBounds.max)];
  const range = Math.abs(endpoints[0] - endpoints[1]);
  const target = read(solution);
  const tolerance = Math.max(0.01, Math.round(range * 2) / 100);
  const describe = (value: number) => {
    const sign = Math.abs(value) < 0.005 ? '' : value < 0 ? '-' : '';
    return sign + Math.abs(value).toFixed(2) + ' ' + unit;
  };
  function evaluate(g: number) {
    const value = read(g);
    const error = Math.abs(value - target);
    return {
      value: describe(value),
      close: error <= tolerance + 1e-9,
      progress: Math.max(0, 1 - error / range),
      direction: g < solution ? 'Try more gravity' : 'Try less gravity',
    };
  }
  return { scene, title, hint, solution, target: describe(target), tolerance, evaluate };
}

// The previous one-day format is a single number and remains readable.
export function solvedWeek(raw: string | null, day: number) {
  return [
    ...new Set(
      (raw ?? '')
        .split(',')
        .map(Number)
        .filter((value) => Number.isInteger(value) && value > day - 7 && value <= day),
    ),
  ].sort((a, b) => a - b);
}

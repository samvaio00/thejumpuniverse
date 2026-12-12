import { launch, speedForRim, earthGravity } from '../science/basketball';
import { scenes, type Trial } from './scenes';
export type Attempt = 'coffee' | 'shot';

export function apparatus(id: Attempt, g: number) {
  if (id === 'coffee')
    return { min: 7, max: 25, step: 0.1, start: 13.8, unit: 'cm', label: 'Cup position', precision: 1 };
  const v = speedForRim(g);
  // Keep the ball above ground at the rim plane, even for the weakest launch.
  const min = Math.ceil(0.8 * v * 10) / 10,
    max = Math.floor(1.23 * v * 10) / 10;
  return {
    min,
    max,
    step: 0.01,
    start: Math.round(Math.max(min, Math.min(max, speedForRim(earthGravity))) * 100) / 100,
    unit: 'm/s',
    label: 'Release speed',
    precision: 2,
  };
}

export function attempt(id: Attempt, g: number, value: number) {
  if (id === 'coffee') {
    const base = scenes.find((s) => s.id === 'coffee')!.trial(g, false);
    const measure = 100 * base.sample(base.duration).x - value;
    const trial: Trial = { ...base, measure, setup: value + ' cm from the spout' };
    const success = Math.abs(measure) <= 2.2;
    return {
      trial,
      success,
      message:
        Math.abs(measure) < 0.05
          ? 'Dead center!'
          : (success ? 'Caught! ' : 'Missed. ') +
            Math.abs(measure).toFixed(2) +
            ' cm ' +
            (measure > 0 ? 'past' : 'short of') +
            ' center. ' +
            (success ? '' : measure > 0 ? 'Slide right.' : 'Slide left.'),
    };
  }
  const ball = launch(g, value);
  const trial: Trial = {
    duration: ball.rimTime,
    measure: ball.rimOffset,
    setup: value + ' m/s release',
    sample: (t) => ball.position(Math.max(0, Math.min(t, ball.rimTime))),
  };
  const success = Math.abs(ball.rimOffset) <= 0.05 && ball.rimVerticalSpeed < 0;
  return {
    trial,
    success,
    message:
      (success ? 'On target! ' : '') +
      Math.abs(ball.rimOffset * 100).toFixed(1) +
      ' cm ' +
      (ball.rimOffset > 0 ? 'above' : 'below') +
      ' the rim. ' +
      (success ? '' : ball.rimOffset > 0 ? 'Ease off.' : 'Add speed.'),
  };
}

import { longJump } from './longJump';
import { launch, speedForRim, earthGravity } from '../science/basketball';
import { scenes, type Trial } from './scenes';
export type Attempt = 'coffee' | 'shot' | 'jump';

export function apparatus(id: Attempt, g: number) {
  if (id === 'coffee')
    return { min: 7, max: 25, step: 0.1, start: 13.8, unit: 'cm', label: 'Cup position', precision: 1 };
  if (id === 'jump') {
    // Keep the farthest possible landing inside the pit at every gravity.
    const max = Math.min(6, Math.floor(100 * Math.sqrt((3.48 * g) / Math.sin((70 * Math.PI) / 180))) / 100);
    const min = Math.max(2.5, Math.ceil(100 * Math.sqrt((0.65 * g) / Math.sin((70 * Math.PI) / 180))) / 100);
    return { min, max, step: 0.01, start: 4, unit: 'm/s', label: 'Takeoff speed', precision: 2 };
  }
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
  if (id === 'jump') {
    const trial = longJump(g, value);
    const error = 100 * (trial.measure - longJump(earthGravity, 4).measure);
    const success = Math.abs(error) <= 3;
    const distance = Math.abs(error).toFixed(1) + ' cm ' + (error > 0 ? 'past' : 'short of') + ' the mark.';
    return {
      trial,
      success,
      message:
        (success ? 'On the mark! ' : '') +
        (Math.abs(error) < 0.05 ? 'Dead center.' : distance) +
        (success ? '' : error > 0 ? ' Ease off.' : ' Add speed.'),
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

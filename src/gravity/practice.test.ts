import { expect, test } from 'vitest';
import { attempt, apparatus } from './attempts';
import { speedForRim, launch } from '../science/basketball';
import { shotPose, shotPreparation } from './basketballAnimation';
import { answers } from './answers';
import { scenes } from './scenes';

test('every dial step permits a centered catch and a descending shot within one control step', () => {
  for (let i = 490; i <= 1471; i++) {
    const g = i / 100;
    const coffee = attempt('coffee', g, Math.round(650 * Math.sqrt(0.44 / g)) / 10);
    const settings = apparatus('shot', g);
    const speed = Math.round(100 * speedForRim(g)) / 100;
    const basket = attempt('shot', g, speed);
    if (!coffee.success || !basket.success || speed < settings.min || speed > settings.max)
      throw Error('Unreachable at ' + g);
    const low = launch(g, settings.min);
    if (low.groundTime <= low.rimTime) throw Error('Flight falls short at ' + g);
  }
});
test('both outcomes report actual signed offsets and the shot leaves the hand continuously', () => {
  expect(attempt('coffee', 6.5, 13.8).message).toContain('right');
  expect(attempt('coffee', 14.71, 13.8).message).toContain('left');
  const trial = attempt('shot', 6.5, 7).trial;
  expect(trial.measure).toBeCloseTo(1.249, 2);
  const pose = shotPose(shotPreparation, trial);
  expect(pose.handX).toBe(90);
  expect(pose.handY).toBeCloseTo(268 - 51 * trial.sample(0).y);
});
test('every experiment has a cited answer linked to reproducible inputs', () => {
  expect(answers.map((a) => a.id).sort()).toEqual(scenes.map((s) => s.id).sort());
  for (const a of answers) {
    expect(a.link).toBe('/articles/gravity/?g=' + a.gravity.toFixed(2) + '&notes=1#' + a.id);
    expect(a.source).toBe(scenes.find((s) => s.id === a.id)?.source);
    expect(a.text).not.toMatch(/NaN|undefined|Infinity/);
  }
});

import { jumpPose, jumpPreparation, board, hipHeight, scale } from './longJump';
test('the chalk mark is reachable on every dial step and modeled flight begins and ends at hip height', () => {
  for (let i = 490; i <= 1471; i++) {
    const g = i / 100;
    const speed = Math.round(400 * Math.sqrt(g / 9.81)) / 100;
    const { trial, success } = attempt('jump', g, speed);
    const { min, max } = apparatus('jump', g);
    if (!success || speed < min || speed > max || attempt('jump', g, max).trial.measure > 3.48)
      throw Error('Jump control range at ' + g);
    const land = jumpPose(trial, jumpPreparation + trial.duration);
    expect(land.y).toBeCloseTo(hipHeight, 7);
    expect(land.x).toBeCloseTo(board + (scale * speed ** 2 * Math.sin((70 * Math.PI) / 180)) / g, 7);
    const peak = jumpPose(trial, jumpPreparation + trial.duration / 2);
    expect(peak.y).toBeCloseTo(hipHeight - (scale * g * trial.duration ** 2) / 8);
  }
});

import {readBook,stamp} from './stamps';
import {cyclingPose} from './cyclist';
test('the passport preserves a personal best and ignores invalid browser records',()=>{
  const first = stamp({},'jump',{tries:2,g:6.5,value:3.26});
  expect(stamp(first,'jump',{tries:3,g:6.5,value:3.26})).toBe(first);
  expect(readBook(JSON.stringify(first))).toEqual(first);
  expect(readBook('{"jump":{"g":0,"value":4,"tries":1}}')).toEqual({});
  expect(readBook('malformed')).toEqual({});
});
test('a braking rider keeps the shoe on the pedal then plants it at the road surface',()=>{
  expect(cyclingPose(.3,1).foot).toEqual([-10,-5]);
  expect(cyclingPose(1.3,1).foot[1]+3).toBe(18);
});

import { court, earthGravity } from '../science/basketball';
import type { GravityScene, Trial } from './scenes';

const ink = '#183342';
const coral = '#f45e49';
const gold = '#ffcf72';
const cream = '#fff7df';
const aqua = '#4bd2bc';
type Pair = [number, number];
type Brush = ReturnType<typeof brush>;

function brush(c: CanvasRenderingContext2D) {
  return {
    line(points: Pair[], color = ink, width = 3) {
      c.beginPath();
      points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    },
    box(x: number, y: number, w: number, h: number, color: string) {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    },
    disk(x: number, y: number, r: number, color: string, ry = r) {
      c.beginPath();
      c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    },
    label(text: string, x: number, y: number) {
      c.font = '700 12px system-ui';
      c.fillStyle = ink;
      c.fillText(text, x, y);
    },
    dashed(points: Pair[], color = cream) {
      c.setLineDash([6, 5]);
      this.line(points, color, 3);
      c.setLineDash([]);
    },
  };
}

function person(b: Brush, x: number, feet: number, pose = 0, color = coral, arm: Pair = [18, -49]) {
  const skin = '#a86046';
  const shirt = -55 + pose * 5;
  b.line([[x - 4, feet - 35], [x - 10 - pose * 10, feet - 17], [x - 10 - pose * 18, feet]], ink, 8);
  b.line([[x + 5, feet - 34], [x + 9 + pose * 14, feet - 16], [x + 11 + pose * 21, feet]], '#28576d', 8);
  b.line([[x - 11 - pose * 18, feet], [x - 3 - pose * 18, feet]], cream, 6);
  b.line([[x + 10 + pose * 21, feet], [x + 20 + pose * 21, feet]], cream, 6);
  b.line([[x, feet + shirt], [x + 1, feet - 34]], color, 19);
  b.disk(x + 1, feet + shirt - 14, 9, skin, 11);
  b.disk(x - 3, feet + shirt - 20, 8, ink, 6);
  b.disk(x + 6, feet + shirt - 14, 1.2, ink);
  b.line([[x + 2, feet + shirt], [x + 12, feet + shirt + 8], [x + arm[0], feet + arm[1]]], skin, 5);
}

function arc(b: Brush, trial: Trial, map: (x: number, y: number) => Pair, earth: boolean) {
  const path = Array.from({ length: 41 }, (_, i) => {
    const p = trial.sample(trial.duration * i / 40);
    return map(p.x, p.y);
  });
  if (earth) b.dashed(path);
  else b.line(path, gold, 2.5);
}

function timeMarks(b: Brush, trial: Trial, map: (x: number, y: number) => Pair) {
  for (let t = .12; t < trial.duration; t += .12) {
    const mark = trial.sample(t);
    const [x, y] = map(mark.x, mark.y);
    b.disk(x, y, 2.4, gold);
  }
}

export function illustrate(c: CanvasRenderingContext2D, scene: GravityScene, trial: Trial, seconds: number, reveal: number) {
  c.clearRect(0, 0, 480, 300);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const b = brush(c);
  const earth = scene.trial(earthGravity, false);
  const p = trial.sample(seconds);
  const end = trial.sample(trial.duration);
  switch (scene.id) {
    case 'shot': {
      const map = (x: number, y: number): Pair => [90 + x * 51, 268 - y * 51];
      const [hx, hy] = map(court.rimDistance, court.rimHeight);
      b.line([[341, 268], [341, hy - 35], [310, hy - 35]], ink, 7);
      b.box(308, hy - 45, 6, 46, cream);
      for (const edge of [-14, -6, 6, 14]) b.line([[hx + edge, hy], [hx + edge / 2, hy + 17]], cream, 2);
      b.line([[hx - 16, hy], [hx + 16, hy]], coral, 4);
      arc(b, earth, map, true);
      arc(b, trial, map, false);
      timeMarks(b, trial, map);
      const reach = 1 - Math.min(1, Math.max(0, seconds - .13) * 2.4);
      person(b, 65, 267, reach * .2, coral, [25, -37 - reach * 60]);
      const [x, y] = map(p.x, p.y);
      b.disk(x, y, 7, '#e37741');
      b.line([[x - 6, y], [x + 6, y]], ink, 1);
      b.line([[x, y - 6], [x - 2, y], [x, y + 6]], ink, 1);
      break;
    }
    case 'coffee': {
      const map = (x: number, y: number): Pair => [177 + x * 520, 221 - y * 520];
      const target = end.x - trial.measure / 100;
      const [mug, top] = map(target, 0);
      b.box(143, 108, 28, 115, ink);
      b.line([[153, 103], [170, 103], [177, 107]], cream, 7);
      b.box(mug - 13, top, 26, 29, cream);
      b.disk(mug, top, 13, '#402c24', 4);
      b.line([[mug + 13, top + 6], [mug + 22, top + 6], [mug + 22, top + 19], [mug + 13, top + 19]], cream, 3);
      person(b, 112, 249, 0, '#37b4a9', [34, -91]);
      arc(b, earth, map, true);
      for (let i = 0; i < 10; i++) {
        const drop = trial.sample(Math.max(0, seconds * 1.7 - i * .020) % trial.duration);
        const [x, y] = map(drop.x, drop.y);
        b.disk(x, y, 2.5, gold);
      }
      break;
    }
    case 'swing': {
      b.line([[98, 270], [151, 58], [326, 58], [373, 270]], ink, 9);
      const [x, y] = [239 + Math.sin(p.y) * p.x * 63, 58 + Math.cos(p.y) * p.x * 63];
      b.dashed([[216, 184], [263, 184]]);
      b.line([[239, 58], [x, y]], cream, 3);
      b.line([[x - 15, y], [x + 15, y]], ink, 7);
      b.line([[x + 2, y - 12], [x + 20, y - 1], [x + 28, y + 10]], '#28576d', 8);
      b.line([[x + 27, y + 10], [x + 34, y + 9]], cream, 5);
      b.line([[x - 4, y - 11], [x - 9, y - 34]], coral, 13);
      b.disk(x - 10, y - 47, 9, '#a86046');
      b.disk(x - 14, y - 51, 7, ink);
      b.line([[x - 6, y - 31], [x + 6, y - 25], [x, y - 41]], '#a86046', 4);
      break;
    }
    case 'step': {
      const baseline = 250 - .24 * 215;
      const ledge = 250 - p.x * 215;
      b.box(59, ledge, 156, 250 - ledge, '#a66e58');
      b.line([[59, ledge], [215, ledge]], cream, 4);
      b.dashed([[225, baseline], [351, baseline]]);
      b.line([[48, 250], [432, 250]], ink, 3);
      for (let t = .045; t < trial.duration; t += .045) {
        b.disk(327, 250 - trial.sample(t).y * 215, 2, gold);
      }
      const travel = Math.min(1, seconds / trial.duration);
      person(b, 235 + 57 * travel, 250 - p.y * 215, Math.sin(travel * Math.PI) * .55, coral);
      break;
    }
    case 'bike': {
      const x = 332 + p.x * 57;
      b.line([[30, 251], [456, 251]], ink, 3);
      b.dashed([[332, 170], [332, 253]]);
      b.label('STOP MARK', 339, 180);
      const start = 332 + trial.sample(0).x * 57;
      b.line([[start, 253], [start, 268]], gold, 3);
      b.label('BRAKE', start-19, 283);
      for (const wheel of [x - 52, x]) {
        b.disk(wheel, 232, 17, ink);
        b.disk(wheel, 232, 14, cream);
        const angle = p.x * 7;
        b.line([[wheel - Math.cos(angle) * 12, 232 - Math.sin(angle) * 12],
          [wheel + Math.cos(angle) * 12, 232 + Math.sin(angle) * 12]], ink, 1.5);
      }
      b.line([[x - 52, 232], [x - 32, 205], [x - 23, 232], [x - 52, 232], [x - 32, 205], [x - 9, 207], [x, 232]], coral, 3);
      b.line([[x - 31, 202], [x - 32, 210], [x - 22, 220], [x - 23, 232]], ink, 6);
      b.line([[x - 32, 202], [x - 19, 181]], aqua, 13);
      b.disk(x - 14, 168, 8, '#a86046');
      b.disk(x - 15, 164, 9, '#eaa942', 5);
      b.line([[x - 15, 184], [x - 6, 195], [x - 9, 204]], '#a86046', 4);
      break;
    }
    case 'scale': {
      person(b, 140, 229, 0, '#398a9c');
      b.box(107, 229, 74, 16, ink);
      b.disk(312, 158, 82, ink);
      b.disk(312, 158, 75, cream);
      for (let i = 0; i <= 10; i++) {
        const angle = Math.PI * (1.2 + i * .16);
        b.line([[312 + 60 * Math.cos(angle), 158 + 60 * Math.sin(angle)], [312 + 68 * Math.cos(angle), 158 + 68 * Math.sin(angle)]], ink, 2);
      }
      const angle = (reading: number) => Math.PI * (1.2 + 1.6 * reading / 100);
      b.dashed([[312, 158], [312 + 55 * Math.cos(angle(64)), 158 + 55 * Math.sin(angle(64))]], '#6b7781');
      const a = angle(p.x * reveal);
      b.line([[312, 158], [312 + 53 * Math.cos(a), 158 + 53 * Math.sin(a)]], coral, 5);
      b.disk(312, 158, 6, ink);
      b.label('kg', 305, 195);
      b.box(106, 253, 76, 5, ink);
      b.box(106, 253, Math.min(76, p.y / 13), 5, aqua);
      b.label(`${p.y.toFixed(0)} N`, 119, 275);
      break;
    }
    case 'spring': {
      const y = 128 + p.x * 2.6 * reveal;
      b.line([[174, 48], [305, 48]], ink, 8);
      b.line(Array.from({ length: 18 }, (_, i) => [240 + (i === 0 || i === 17 ? 0 : i % 2 ? 10 : -10), 48 + (y - 48) * i / 17]), gold, 2 + p.y / 65);
      b.dashed([[298, 128 + earth.measure * 2.6], [360, 128 + earth.measure * 2.6]]);
      b.line([[228, y + 15], [240, y], [252, y + 15]], ink, 3);
      b.box(215, y + 10, 50, 47, '#d09554');
      b.disk(229, y + 8, 8, '#fba648');
      b.disk(250, y + 7, 9, '#6fae76');
      b.line([[222, y + 51], [258, y + 51]], '#9c623e', 2);
      break;
    }
    case 'jump': {
      const map = (x: number, y: number): Pair => [84 + x * 105, 255 - y * 105];
      const [marker] = map(earth.measure, 0);
      b.box(79, 254, 364, 25, '#d6b780');
      b.dashed([[marker, 198], [marker, 259]]);
      arc(b, earth, map, true);
      arc(b, trial, map, false);
      timeMarks(b, trial, map);
      const [x, y] = map(p.x, p.y);
      person(b, x, y, Math.sin(Math.PI * Math.min(1, seconds / trial.duration)) * .94, '#227b85', [24, -58]);
      break;
    }
    case 'tap': {
      const tank = 150 - p.x * 63;
      b.box(75, tank - 24, 98, 49, ink);
      b.box(80, tank, 88, 20, aqua);
      b.line([[140, tank + 22], [140, 150], [278, 150], [278, 163]], '#d7a353', 9);
      b.dashed([[63, 150 - earth.sample(0).x * 63], [180, 150 - earth.sample(0).x * 63]]);
      b.box(254, 225 - p.y * 36, 49, p.y * 36, aqua);
      b.line([[250, 181], [254, 229], [303, 229], [307, 181]], cream, 4);
      for (let t = 1; t < trial.duration; t++) {
        const fill = trial.sample(t).y;
        b.line([[302, 225 - fill * 36], [311, 225 - fill * 36]], gold, 1.5);
      }
      if (p.y < 1) {
        for (let i = 0; i < 6; i++) b.disk(278, 169 + ((seconds * 85 + i * 9) % 51), 2.2, aqua);
      }
      person(b, 350, 235, 0, coral, [-37, -32]);
      break;
    }
    case 'door': {
      b.box(115, 66, 145, 138, ink);
      b.box(126, 78, 125, 111, '#735c49');
      b.line([[129, 128], [250, 128]], '#dec3a0', 4);
      b.disk(171, 117, 9, gold);
      b.disk(196, 169, 9, cream, 14);
      const direction = Math.abs(p.x) < .00001 ? .55 : p.x > 0 ? 0 : 1;
      const angle = (.55 + (direction - .55) * reveal) * 1.28;
      const edge = 120 + 135 * Math.cos(angle);
      b.box(120, 69, edge - 120, 130, '#b78159');
      b.line([[121, 69], [edge, 69], [edge, 199]], cream, 2);
      b.disk(edge - 8, 133, 4, ink);
      b.line([[edge, 92], [293, 92], [293, 156 + angle * 22]], gold, 3);
      const weightSize = 24 * Math.sqrt(p.y / 1.2);
      b.box(293 - weightSize / 2, 149 + angle * 22, weightSize, weightSize, ink);
      b.dashed([[255, 199], [255, 218]]);
      break;
    }
  }
}

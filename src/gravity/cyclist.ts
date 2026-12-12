import { easeSmooth, fillPath, strokePath, type Pair } from './drawing';

// Contact points stay fixed to the frame during braking. The near shoe comes
// off its pedal as the bike stops, then bears weight on the road.
export function cyclingPose(time: number, duration: number) {
  const brake = easeSmooth(time / 0.12) * (1 - easeSmooth((time - duration) / 0.32));
  const plant = easeSmooth((time - duration + 0.09) / 0.26);
  const hip: Pair = [-28 - 4 * brake + 3 * plant, -29 + 5 * plant];
  const shoulder: Pair = [hip[0] + 12 - 4 * brake, hip[1] - 24 - 2 * brake];
  const foot: Pair = [-10 - 12 * plant, -5 + 20 * plant];
  return { hip, shoulder, foot, plant, brake };
}
export function cyclist(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  duration: number,
  miss: number,
) {
  const { hip, shoulder, foot, plant, brake } = cyclingPose(t, duration);
  const [sx, sy] = shoulder;
  const speed = Math.max(0, 1 - t / duration);
  const line = (points: Pair[], color: string, width: number) => strokePath(c, points, color, width);
  c.save();
  c.translate(x, y);
  const crank: Pair = [-18, 0];
  const back: Pair = [-26, 5];
  line([back, crank, [-10, -5]], '#e1bb77', 2);
  line([hip, [-12, -10], back], '#1e3035', 7);
  line([back, [-18, 5]], '#d6bd99', 4);
  const knee: Pair = [-5 - 4 * plant, -20 + 12 * plant];
  line([hip, knee, foot], '#192f37', 9);
  line([hip, knee, foot], '#395363', 6);
  line(
    [
      [knee[0] + 2, knee[1]],
      [foot[0] + 2, foot[1]],
    ],
    '#688698',
    1.4,
  );
  line([foot, [foot[0] + 9, foot[1]]], '#df733e', 5);
  line(
    [
      [foot[0] - 2, foot[1] + 2],
      [foot[0] + 11, foot[1] + 2],
    ],
    '#fff3d2',
    2,
  );
  line([hip, shoulder], '#153c38', 17);
  line([[hip[0] + 1, hip[1] - 1], shoulder], '#247673', 14);
  line(
    [
      [hip[0] + 6, hip[1] - 2],
      [sx + 6, sy + 2],
    ],
    '#74b6a1',
    2,
  );
  line(
    [
      [hip[0] - 5, hip[1] - 5],
      [sx - 6, sy + 4],
    ],
    '#bd6938',
    11,
  );
  line(
    [
      [hip[0] - 6, hip[1] - 5],
      [sx - 7, sy + 4],
    ],
    '#edaa61',
    2,
  );
  c.save();
  c.translate(sx + 4, sy - 10);
  c.rotate(0.12 + plant * (miss > 0.05 ? 0.26 : -0.08));
  const face = c.createRadialGradient(4, -4, 1, 1, 0, 10);
  face.addColorStop(0, '#ffc891');
  face.addColorStop(1, '#af5631');
  fillPath(c, 'M-8 -3 Q-1 -11 7 -5 L8 0 11 2 8 3 Q8 10 3 9 L-6 6Z', face);
  line(
    [
      [-6, 0],
      [-2, 6],
      [4, 8],
    ],
    '#332b23',
    1.4,
  );
  line(
    [
      [5, 0],
      [5, 1],
    ],
    '#132526',
    2,
  );
  line(
    [
      [4, 5],
      [6, 5 + plant * (miss > 0.05 ? -1 : 1)],
    ],
    '#5f3121',
    1,
  );
  const helmet = c.createLinearGradient(0, -13, 0, 0);
  helmet.addColorStop(0, '#ffdc83');
  helmet.addColorStop(1, '#d07125');
  fillPath(c, 'M-11 -1 Q-12 -13 0 -13 Q10 -13 12 -5 L14 -3 L-10 1Z', helmet);
  line(
    [
      [-8, -3],
      [11, -6],
    ],
    '#fff1c4',
    1.7,
  );
  for (const u of [-5, 0, 5])
    line(
      [
        [u - 2, -9],
        [u, -8],
      ],
      '#8c4d23',
      1.8,
    );
  c.restore();
  // A scarf settles as relative air speed falls.
  c.save();
  c.translate(sx, sy);
  c.rotate(-1.12 * (1 - speed));
  c.beginPath();
  c.moveTo(5, 0);
  c.bezierCurveTo(-8, 4, -13, -6 * Math.sin(t * 18) * speed, -27, -1 + 5 * Math.cos(t * 12) * speed);
  c.strokeStyle = '#ffcc68';
  c.lineWidth = 4;
  c.stroke();
  c.restore();
  const elbow: Pair = [sx + 6 + 4 * brake, sy + 14 - 3 * brake];
  const hand: Pair = [-6, -34];
  line([shoulder, elbow, hand], '#123831', 7);
  line([shoulder, elbow, hand], '#379487', 5);
  line(
    [
      [sx - 1, sy],
      [elbow[0] - 1, elbow[1]],
    ],
    '#87c8ab',
    1.3,
  );
  line([hand, [-4, -34]], '#fbc18b', 5);
  c.restore();
}

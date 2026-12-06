import { court, earthGravity, shot } from '../science/basketball';

const width = 560;
const height = 440;
const scale = 64;
const origin = 100;
const floor = 396;
const px = (x: number) => origin + x * scale;
const py = (y: number) => floor - y * scale;
type Point = [number, number];

function line(ctx: CanvasRenderingContext2D, points: Point[], color: string, weight: number) {
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.stroke();
}

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function pointPath(ctx: CanvasRenderingContext2D, gravity: number, adjusted: boolean, color: string) {
  const flight = shot(gravity, adjusted);
  const end = flight.rimTime;
  const points: Point[] = Array.from({ length: 72 }, (_, i) => {
    const p = flight.position(end * i / 71);
    return [px(p.x), py(p.y)];
  });
  line(ctx, points, color, 2);
}

export function paintCourt(ctx: CanvasRenderingContext2D, gravity: number, adjusted: boolean, time: number) {
  ctx.fillStyle = '#e1eeea';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#c1d9d1';
  for (const [x, y, w] of [[0, 188, 112], [136, 229, 132], [289, 177, 118], [434, 220, 126]]) {
    ctx.fillRect(x, y, w, floor - y);
    ctx.save();
    ctx.fillStyle = '#daebe5';
    for (let wx = x + 13; wx < x + w - 8; wx += 19) {
      for (let wy = y + 17; wy < 325; wy += 22) ctx.fillRect(wx, wy, 7, 11);
    }
    ctx.restore();
  }
  ctx.fillStyle = '#a9c4ad';
  ctx.fillRect(0, 346, width, 50);
  ctx.fillStyle = '#d1b799';
  ctx.fillRect(0, floor, width, height - floor);
  line(ctx, [[0, 419], [560, 419]], '#f9f1dd', 2);
  oval(ctx, 66, floor + 5, 54, 7, '#bba184');

  const hoopX = px(court.rimDistance);
  const hoopY = py(court.rimHeight);
  line(ctx, [[425, floor], [425, hoopY - 61], [388, hoopY - 61]], '#3f6465', 8);
  ctx.fillStyle = '#f7f9ef';
  ctx.fillRect(384, hoopY - 73, 7, 75);
  for (const point of [-16, -8, 0, 8, 16]) {
    line(ctx, [[hoopX + point, hoopY], [hoopX + point * 0.6, hoopY + 22]], '#f9fbf4', 2);
  }
  line(ctx, [[hoopX - 17, hoopY + 12], [hoopX + 17, hoopY + 12]], '#f9fbf4', 2);
  line(ctx, [[hoopX - 19, hoopY], [hoopX + 19, hoopY]], '#984638', 5);

  ctx.setLineDash([7, 6]);
  pointPath(ctx, earthGravity, false, '#3a666b');
  ctx.setLineDash([]);
  pointPath(ctx, gravity, adjusted, '#a23d25');

  const flight = shot(gravity, adjusted);
  const releasesIn = .31;
  const local = time - releasesIn;
  const lift = Math.min(1, Math.max(0, time / releasesIn));
  const recover = Math.min(1, Math.max(0, (local - .2) * 1.5));
  const handX = 83 + 17 * lift - 15 * recover;
  const handY = py(court.releaseHeight) + 32 * (1 - lift) + 43 * recover;
  ctx.lineCap = 'round';
  line(ctx, [[63, 345], [55, 368], [49, 390]], '#2b4059', 12);
  line(ctx, [[71, 345], [78, 367], [84, 390]], '#3d5371', 12);
  line(ctx, [[48, 391], [60, 391]], '#f7f4e9', 8);
  line(ctx, [[83, 391], [94, 391]], '#f7f4e9', 8);
  line(ctx, [[66, 316], [67, 344]], '#db653f', 24);
  oval(ctx, 66, 300, 12, 14, '#995940');
  oval(ctx, 61, 292, 11, 8, '#2e2626');
  oval(ctx, 72, 299, 1.4, 1.4, '#2e2626');
  line(ctx, [[72, 317], [83, 307 - 11 * lift], [handX, handY + 6]], '#995940', 7);

  const end = flight.rimTime;
  {
    const p = flight.position(Math.min(end, Math.max(0, local)));
    const x = local < 0 ? handX : px(p.x);
    const y = local < 0 ? handY : py(p.y);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.max(0, local) * 7);
    oval(ctx, 0, 0, 8, 8, '#bd5130');
    line(ctx, [[-7, 0], [7, 0]], '#6e2d21', 1);
    line(ctx, [[0, -7], [-2, 0], [0, 7]], '#6e2d21', 1);
    ctx.restore();
  }
  ctx.lineCap = 'butt';
}

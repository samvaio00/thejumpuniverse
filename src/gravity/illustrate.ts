import { drawCoffee } from './pour';
import { paintBasketball } from './basketballAnimation';
import {
  badge,
  clamp01,
  contactShadow,

  drawMaya,
  drawSam,
  easeOutCubic,
  easeSmooth,
  fillPath,
  glowRibbon,
  measureBracketH,
  measureBracketV,
  palette,
  strokePath,
  type Mood,
  type Pair,
} from './drawing';
import { earthGravity } from '../science/basketball';
import type { GravityScene, Trial } from './scenes';

function sampleArc(trial: Trial, map: (x: number, y: number) => Pair, upto = trial.duration, steps = 44): Pair[] {
  if (upto <= 0) return [];
  return Array.from({ length: steps + 1 }, (_, i) => {
    const pt = trial.sample((upto * i) / steps);
    return map(pt.x, pt.y);
  });
}

function drawSwing(c: CanvasRenderingContext2D, trial: Trial, earth: Trial, seconds: number) {
  const pivotX = 240;
  const pivotY = 48;
  const scale = 54;
  const length = trial.sample(0).x;
  const angle = trial.sample(seconds).y;
  const earthLen = earth.sample(0).x;
  const earthAngle = earth.sample(seconds).y;

  const seatX = pivotX + Math.sin(angle) * length * scale;
  const seatY = pivotY + Math.cos(angle) * length * scale;
  const ghostX = pivotX + Math.sin(earthAngle) * earthLen * scale;
  const ghostY = pivotY + Math.cos(earthAngle) * earthLen * scale;
  const ratioT = trial.duration / earth.duration;
  const isSynced = Math.abs(ratioT - 1) < 0.02;

  // Ground shadows on woodchips
  contactShadow(c, 114, 273, 18, 4.5, 0.34);
  contactShadow(c, 366, 273, 18, 4.5, 0.34);
  contactShadow(c, seatX, 273, 24, 5, 0.24);

  // 3D-shaded tubular steel A-frame
  strokePath(c, [[114, 273], [156, pivotY], [324, pivotY], [366, 273]], '#172e28', 10);
  strokePath(c, [[116, 272], [157, pivotY + 1]], '#3f6d61', 3.2);
  strokePath(c, [[364, 272], [323, pivotY + 1]], '#3f6d61', 3.2);
  strokePath(c, [[156, pivotY - 1.5], [324, pivotY - 1.5]], '#5c8f81', 2.4);

  // Luminous angular sweep arc for Maya's current chain length
  c.save();
  c.strokeStyle = 'rgba(255, 232, 168, 0.22)';
  c.lineWidth = 8;
  c.beginPath();
  c.arc(pivotX, pivotY, length * scale, Math.PI / 2 - 0.26, Math.PI / 2 + 0.26);
  c.stroke();
  c.strokeStyle = 'rgba(255, 232, 168, 0.65)';
  c.lineWidth = 1.8;
  c.beginPath();
  c.arc(pivotX, pivotY, length * scale, Math.PI / 2 - 0.26, Math.PI / 2 + 0.26);
  c.stroke();
  c.restore();

  // Ethereal live Earth-pace ghost pendulum!
  if (!isSynced) {
    strokePath(c, [[pivotX, pivotY], [ghostX, ghostY]], 'rgba(255, 248, 224, 0.45)', 2.2, [5, 5]);
    c.save();
    c.fillStyle = 'rgba(255, 248, 224, 0.22)';
    c.strokeStyle = 'rgba(255, 248, 224, 0.85)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(ghostX, ghostY, 10, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
    badge(c, 'Earth pace', ghostX, ghostY + 22, 'rgba(24, 48, 42, 0.78)', palette.creamWarm);
  }

  // Earth chain-length reference tick
  const earthBottomY = pivotY + earthLen * scale;
  strokePath(c, [[pivotX - 30, earthBottomY], [pivotX + 30, earthBottomY]], 'rgba(255, 247, 223, 0.45)', 1.6, [4, 4]);

  // Metallic chain with sunlit glints
  strokePath(c, [[pivotX, pivotY], [seatX, seatY]], '#1a2f2a', 4.6);
  strokePath(c, [[pivotX, pivotY], [seatX, seatY]], '#e6dec6', 2.4);
  // Top brass pivot ring
  c.fillStyle = palette.goldBright;
  c.beginPath();
  c.arc(pivotX, pivotY, 5.8, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = palette.ink;
  c.lineWidth = 1.6;
  c.stroke();

  // Motion-blur swoosh arc behind Maya at peak velocity
  const vel = -Math.sin((2 * Math.PI * seconds) / trial.duration);
  if (Math.abs(vel) > 0.25) {
    const trailAngle = angle - vel * 0.08;
    const tx = pivotX + Math.sin(trailAngle) * length * scale;
    const ty = pivotY + Math.cos(trailAngle) * length * scale;
    strokePath(c, [[tx, ty - 16], [seatX, seatY - 16]], 'rgba(255, 232, 168, 0.35)', 6);
  }

  // Shaded Maya seated on the swing
  c.save();
  c.translate(seatX, seatY);
  c.rotate(-angle * 0.78);
  // Warm wooden plank seat
  strokePath(c, [[-18, 0], [18, 0]], '#6e3d20', 7.5);
  strokePath(c, [[-17, -1.8], [17, -1.8]], '#d6975e', 2.4);
  const kick = vel * 8;
  strokePath(c,[[-3,-4],[13,5],[17+kick,20]],'#183749',7);
  strokePath(c,[[17+kick,20],[25+kick,20]],'#f3d5a5',4);

  strokePath(c, [[3, -4], [19, 3 - kick * 0.5], [27 + kick, 14 - kick * 0.3]], '#2e5568', 7.5);
  strokePath(c, [[25 + kick, 14 - kick * 0.3], [34 + kick, 13 - kick * 0.3]], palette.creamWarm, 4.8);
  const gTop = c.createLinearGradient(-9, -34, 9, -4);
  gTop.addColorStop(0, '#b5452e');
  gTop.addColorStop(1, '#eb7f5e');
  fillPath(c, 'M-9 -32 Q0 -36 9 -32 L10 -3 Q0 0 -10 -3 Z', gTop);
  strokePath(c, [[-8, -18], [8, -18]], '#f7dfaa', 2.8);
  c.save();
  c.translate(-2, -44);
  strokePath(c, [[-7, -3], [-16 - vel * 7, 1 + Math.abs(vel) * 3], [-22 - vel * 11, 8]], palette.hair, 4.8);
  const gHead = c.createRadialGradient(2, -2, 1, 0, 0, 10);
  gHead.addColorStop(0, '#d89065');
  gHead.addColorStop(1, palette.skin);
  c.fillStyle = gHead;
  c.beginPath();
  c.ellipse(0, 0, 8.2, 9.2, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = palette.hair;
  c.beginPath();
  c.ellipse(-1.5, -5, 8.5, 5.5, -0.15, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = palette.ink;
  c.beginPath();
  c.arc(4.5, -1, 1.35, 0, Math.PI * 2);
  c.fill();
  strokePath(c, [[2.5, 4], [5.2, 6], [7.2, 4.2]], palette.ink, 1.3);
  c.restore();
  strokePath(c, [[-2, -28], [6, -22], [1, -34]], '#d95f44', 5);
  c.restore();

  // Live Dual-Orbit Rhythm Metronome in top-right corner!
  const mx = 426;
  const my = 52;
  const mr = 24;
  c.save();
  c.fillStyle = 'rgba(20, 44, 38, 0.86)';
  c.beginPath();
  c.arc(mx, my, mr + 5, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(255, 244, 214, 0.25)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(mx, my, mr, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.arc(mx, my, mr - 7, 0, Math.PI * 2);
  c.stroke();
  // Earth orbiting dot (outer ring)
  const aE = -Math.PI / 2 + (2 * Math.PI * seconds) / earth.duration;
  c.fillStyle = palette.creamWarm;
  c.beginPath();
  c.arc(mx + Math.cos(aE) * mr, my + Math.sin(aE) * mr, 3.3, 0, Math.PI * 2);
  c.fill();
  // Maya orbiting dot (inner ring)
  const aM = -Math.PI / 2 + (2 * Math.PI * seconds) / trial.duration;
  c.fillStyle = isSynced ? palette.aqua : palette.coral;
  c.beginPath();
  c.arc(mx + Math.cos(aM) * (mr - 7), my + Math.sin(aM) * (mr - 7), 3.6, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = palette.creamWarm;
  c.font = '700 8.5px system-ui, sans-serif';
  c.fillText('SYNC', mx - 12, my + 3);
  c.restore();

  if (Math.abs(length - earthLen) > 0.05) {
    measureBracketV(c, 190, pivotY, pivotY + length * scale, `${length.toFixed(2)} m`, -34);
  }

}

/* -------------------------------------------------------------------------- */
/* 04 · THE LAST STEP                                                         */
/* -------------------------------------------------------------------------- */
function drawStep(c: CanvasRenderingContext2D, trial: Trial, earth: Trial, seconds: number) {
  const groundY = 258;
  const pxPerMeter = 235;
  const height = trial.sample(0).x;
  const earthH = earth.sample(0).x;
  const ledgeY = groundY - height * pxPerMeter;
  const earthLedgeY = groundY - earthH * pxPerMeter;

  // Ground line & cast stoop shadow
  strokePath(c, [[24, groundY], [456, groundY]], palette.ink, 3);
  c.fillStyle = 'rgba(16, 36, 31, 0.25)';
  c.fillRect(204, groundY - 5, 22, 6);

  // 3D sunlit sandstone stoop
  c.save();
  const gStone = c.createLinearGradient(52, ledgeY, 52, groundY);
  gStone.addColorStop(0, '#c99b76');
  gStone.addColorStop(0.25, '#ab7b59');
  gStone.addColorStop(1, '#855a3e');
  c.fillStyle = gStone;
  c.fillRect(52, ledgeY + 10, 152, Math.max(0, groundY - ledgeY - 10));
  // Sunlit overhanging stone cap
  const gCap = c.createLinearGradient(48, ledgeY, 48, ledgeY + 11);
  gCap.addColorStop(0, '#f2dfc0');
  gCap.addColorStop(1, '#cfb089');
  c.fillStyle = gCap;
  c.fillRect(48, ledgeY, 160, 11);
  c.strokeStyle = palette.ink;
  c.lineWidth = 2;
  c.strokeRect(52, ledgeY + 10, 152, Math.max(0, groundY - ledgeY - 10));
  c.strokeRect(48, ledgeY, 160, 11);
  c.restore();

  // Earth 24 cm dashed reference line
  strokePath(c, [[214, earthLedgeY], [358, earthLedgeY]], 'rgba(255, 247, 223, 0.72)', 1.8, [5, 5]);
  badge(c, 'Earth 24 cm', 350, earthLedgeY - 13, 'rgba(24, 48, 42, 0.84)', palette.creamWarm);

  // Height bracket on left
  measureBracketV(c, 34, ledgeY, groundY, `${(height * 100).toFixed(0)} cm`, 28);

  const tClamped = Math.min(seconds, trial.duration);
  const progress = clamp01(seconds / Math.max(0.01, trial.duration));
  const landed = seconds >= trial.duration;
  const afterLanding = Math.max(0, seconds - trial.duration);
  const impactRatio = trial.measure / earth.measure;


  // Samples every 65 ms at constant horizontal speed.
  for (let t=.065;t<tClamped;t+=.065) {
    c.fillStyle='#ffdf94';
    c.beginPath();c.arc(212+155*t,groundY-trial.sample(t).y*pxPerMeter,3,0,Math.PI*2);c.fill();
  }
  const p = trial.sample(tClamped);
  const mayaX = 212 + 155 * tClamped;
  const mayaFeetY = groundY - p.y * pxPerMeter;
  const airFrac = clamp01(p.y / 0.5);
  contactShadow(c, mayaX, groundY + 2, 23 * (1 - airFrac * 0.45), 4.5, 0.34 * (1 - airFrac * 0.5));

  const landingSquash = landed ? Math.sin(Math.PI * clamp01(afterLanding/.24)) * clamp01(impactRatio * 0.72) : 0;
  const mood: Mood = !landed
    ? 'neutral'
    : Math.abs(impactRatio - 1) < 0.03
      ? 'happy'
      : impactRatio > 1.08
        ? 'strained'
        : 'happy';

  drawMaya(c, mayaX, mayaFeetY, {
    mood,
    facing: 1,
    crouch: landingSquash,
    stride: landed ? 0.1 : Math.sin(progress * Math.PI) * 0.65,
    ponytailAngle: landed ? -0.15 : -0.68 * progress,
    armMode: landed ? 'relaxed' : 'balance',
  });

  // Glowing vertical landing-speed gauge on right
  const gx = 424;
  const gTop = 94;
  const gH = 148;
  const maxV = 3.2;
  c.save();
  c.fillStyle = 'rgba(20, 44, 38, 0.86)';
  c.beginPath();
  c.roundRect(gx - 10, gTop, 20, gH, 7);
  c.fill();
  c.strokeStyle = 'rgba(255, 244, 214, 0.22)';
  c.lineWidth = 1.2;
  c.stroke();
  const curV = landed ? trial.measure : trial.measure * progress;
  const fillH = clamp01(curV / maxV) * (gH - 8);
  const gBar = c.createLinearGradient(0, gTop + gH, 0, gTop);
  gBar.addColorStop(0, palette.aqua);
  gBar.addColorStop(0.65, palette.gold);
  gBar.addColorStop(1, palette.coral);
  c.fillStyle = gBar;
  c.beginPath();
  c.roundRect(gx - 5.5, gTop + gH - 4 - fillH, 11, fillH, 4);
  c.fill();
  const earthTickY = gTop + gH - 4 - (earth.measure / maxV) * (gH - 8);
  strokePath(c, [[gx - 15, earthTickY], [gx + 15, earthTickY]], palette.creamWarm, 2.2);
  badge(c, `${trial.measure.toFixed(2)} m/s`, gx - 4, gTop - 13);
  c.restore();


}

/* -------------------------------------------------------------------------- */
/* 05 · BRAKING BIKE                                                          */
/* -------------------------------------------------------------------------- */
function drawBike(c: CanvasRenderingContext2D, trial: Trial, earth: Trial, seconds: number) {
  const roadY = 250;
  const stopX = 314;
  const pxPerMeter = 50;
  const tClamped = Math.min(seconds, trial.duration);
  const p = trial.sample(tClamped);
  const startPos = trial.sample(0).x;
  const endPos = trial.sample(trial.duration).x;
  const bikeX = stopX + p.x * pxPerMeter;
  const startX = stopX + startPos * pxPerMeter;
  const endX = stopX + endPos * pxPerMeter;
  const stopped = seconds >= trial.duration;
  const afterStop = Math.max(0, seconds - trial.duration);
  const speedRatio = clamp01(1 - tClamped / Math.max(0.01, trial.duration));
  const currentSpeed = 5 * speedRatio;
  const overshoot = trial.measure;

  // Shaded bike-lane pavement strip
  c.save();
  const gRoad = c.createLinearGradient(0, roadY, 0, roadY + 26);
  gRoad.addColorStop(0, 'rgba(20, 46, 40, 0.56)');
  gRoad.addColorStop(1, 'rgba(14, 30, 26, 0.25)');
  c.fillStyle = gRoad;
  c.fillRect(16, roadY, 448, 25);
  strokePath(c, [[16, roadY], [464, roadY]], palette.creamWarm, 2.5);

  // Glowing terracotta overshoot danger carpet if bike crosses the stop line!
  if (bikeX > stopX + 2) {
    const gWarn = c.createLinearGradient(stopX, roadY, bikeX, roadY);
    gWarn.addColorStop(0, 'rgba(217, 102, 54, 0.72)');
    gWarn.addColorStop(1, 'rgba(173, 63, 32, 0.45)');
    c.fillStyle = gWarn;
    c.fillRect(stopX, roadY + 2, bikeX - stopX, 21);
  }

  // Stop chalk line & metallic STOP sign
  strokePath(c, [[stopX, 168], [stopX, roadY + 23]], palette.creamWarm, 2.5, [6, 5]);
  c.fillStyle = '#c13d22';
  c.strokeStyle = palette.creamWarm;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(stopX, 155, 13.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = palette.creamWarm;
  c.font = '700 8px system-ui, sans-serif';
  c.fillText('STOP', stopX - 11.5, 158);
  c.restore();

  // Brake mark
  strokePath(c, [[startX, roadY - 7], [startX, roadY + 20]], palette.goldBright, 3.2);
  badge(c, 'BRAKE', startX, roadY + 32, 'rgba(20, 44, 38, 0.92)', palette.goldBright);

  // Ground shadow under bike
  contactShadow(c, bikeX - 24, roadY + 2, 44, 5.5, 0.36);

  // Detailed shaded city bicycle
  const wheelY = roadY - 18;
  const spin = (p.x-startPos)*pxPerMeter/18;
  for (const wx of [bikeX - 48, bikeX]) {
    c.save();
    c.strokeStyle = '#182b27';
    c.lineWidth = 4.4;
    c.beginPath();
    c.arc(wx, wheelY, 16, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#e8dfc4';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(wx, wheelY, 12.8, 0, Math.PI * 2);
    c.stroke();
    for (let s = 0; s < 4; s++) {
      const a = spin + (s * Math.PI) / 4;
      strokePath(
        c,
        [[wx - Math.cos(a) * 12, wheelY - Math.sin(a) * 12], [wx + Math.cos(a) * 12, wheelY + Math.sin(a) * 12]],
        'rgba(32, 54, 49, 0.52)',
        1.1,
      );
    }
    c.fillStyle = palette.goldBright;
    c.beginPath();
    c.arc(wx, wheelY, 3, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  // Shaded coral frame & chrome handlebars
  strokePath(
    c,
    [
      [bikeX - 48, wheelY],
      [bikeX - 28, wheelY - 26],
      [bikeX - 18, wheelY],
      [bikeX - 48, wheelY],
      [bikeX - 28, wheelY - 26],
      [bikeX - 6, wheelY - 25],
      [bikeX, wheelY],
    ],
    palette.coral,
    3.6,
  );
  strokePath(c, [[bikeX - 9, wheelY - 34], [bikeX - 3, wheelY - 34], [bikeX - 6, wheelY - 25]], '#d6dbd2', 3);
  strokePath(c, [[bikeX - 35, wheelY - 29], [bikeX - 22, wheelY - 29]], palette.ink, 4.5);

  // Shaded Jo riding & leaning back under braking
  const leanBack = .19*easeSmooth(seconds/.13)*(1-easeSmooth(afterStop/.26));
  c.save();
  c.translate(bikeX - 28, wheelY - 29);
  c.rotate(-leanBack);
  // Far leg, pedal and shoe. The rider coasts under braking.
  strokePath(c, [[-2,0], [14,10], [3,24]], '#293e46',6);
  strokePath(c, [[3,24],[10,25]],'#eadebe',3);
  strokePath(c, [[10,28],[17,28]],'#fff3d2',4);
  strokePath(c, [[0, 2], [9, 14], [10, 28]], '#183338', 6.8);
  strokePath(c, [[-1, 0], [11, -24]], palette.teal, 13.5);
  strokePath(c, [[1, -2], [12, -23]], palette.tealLight, 3);
  // Fluttering sunlit scarf
  if (speedRatio > 0.06) {
    const fl = Math.sin(seconds * 20) * 3.5;
    strokePath(c, [[7, -22], [-7 - speedRatio * 15, -22 + fl], [-16 - speedRatio * 20, -17 - fl]], palette.goldBright, 4.2);
  }
  c.fillStyle = palette.skinLight;
  c.beginPath();
  c.arc(16, -34, 8, 0, Math.PI * 2);
  c.fill();
  const gHelm = c.createRadialGradient(14, -40, 1, 15, -37, 10);
  gHelm.addColorStop(0, '#ffd478');
  gHelm.addColorStop(1, '#cf8827');
  c.fillStyle = gHelm;
  c.beginPath();
  c.arc(15, -37, 9.4, Math.PI, Math.PI * 2.05);
  c.fill();
  c.fillStyle = palette.ink;
  c.beginPath();
  c.arc(20, -34, overshoot > 0.1 && stopped ? 2.1 : 1.35, 0, Math.PI * 2);
  c.fill();
  strokePath(c, [[10, -21], [17, -11], [22*Math.cos(leanBack)+5*Math.sin(leanBack),22*Math.sin(leanBack)-5*Math.cos(leanBack)]], palette.teal, 5.2);
  c.restore();

  // Live speed telemetry pill in top-right
  badge(c, `${currentSpeed.toFixed(1)} m/s`, 432, 24, stopped ? 'rgba(36, 76, 64, 0.92)' : 'rgba(140, 51, 24, 0.9)');

  // Cleanly positioned overshoot measurement bracket above STOP sign
  const isSpotOn = Math.abs(overshoot) < 0.03;
  if (stopped && !isSpotOn) {
    measureBracketH(c, stopX, endX, 120, `${overshoot > 0 ? '+' : ''}${overshoot.toFixed(2)} m`, overshoot > 0 ? '#ffd0a8' : palette.goldBright);
  }

}

/* -------------------------------------------------------------------------- */
/* 06 · BATHROOM SCALE                                                        */
/* -------------------------------------------------------------------------- */
function drawScale(c: CanvasRenderingContext2D, trial: Trial, earth: Trial, reveal: number) {
  const reading = trial.sample(0).x;
  const forceN = trial.sample(0).y;
  const earthN = earth.sample(0).y;
  const gRatio = forceN / earthN;
  // Equilibrium reading only.
  const settle = easeSmooth(reveal);
  const currentReading = Math.max(0, reading * settle);
  const isTrueMass = Math.abs(reading - 64) < 0.3;

  const floorY = 248;
  contactShadow(c, 128, floorY + 2, 48, 5.5, 0.34);

  // Scale base with cutaway internal spring window!
  const compress = clamp01(gRatio * 0.52) * 5.5 * easeOutCubic(reveal);
  c.save();
  const gBase = c.createLinearGradient(82, floorY - 18, 174, floorY);
  gBase.addColorStop(0, '#1d3833');
  gBase.addColorStop(0.5, '#2e554e');
  gBase.addColorStop(1, '#182e2a');
  c.fillStyle = gBase;
  c.beginPath();
  c.roundRect(82, floorY - 16, 92, 17, 4.5);
  c.fill();
  // Cutaway spring coils inside base
  c.fillStyle = '#0f201d';
  c.fillRect(114, floorY - 13, 28, 11);
  const coilPts: Pair[] = [[128, floorY - 13 + compress * 0.5]];
  for (let i = 1; i <= 5; i++) {
    coilPts.push([128 + (i % 2 ? 7 : -7), floorY - 13 + compress * 0.5 + ((10 - compress * 0.5) * i) / 5]);
  }
  strokePath(c, coilPts, palette.goldBright, 1.5);
  // Top weighing plate
  c.fillStyle = palette.creamWarm;
  c.beginPath();
  c.roundRect(87, floorY - 20 + compress, 82, 6.5, 3);
  c.fill();
  c.restore();

  // Shaded Sam standing on the scale
  const mood: Mood = isTrueMass ? 'happy' : reading < 64 ? 'surprised' : 'strained';
  drawSam(c, 128, floorY - 19 + compress, {
    mood,
    crouch: gRatio > 1.12 ? 0.24 * easeOutCubic(reveal) : 0,
    scale: 1.05,
    showShadow: false,
  });

  // Luminous downward gravity field arrows scaled continuously to weight force mg!
  const arrowLen = 18 + gRatio * 28;
  const arrowW = 2 + gRatio * 1.4;
  for (const ax of [72, 184]) {
    const topY = 172 - arrowLen * 0.35;
    const botY = topY + arrowLen;
    strokePath(c, [[ax, topY], [ax, botY]], palette.goldGlow, arrowW * 3);
    strokePath(c, [[ax, topY], [ax, botY]], palette.goldBright, arrowW);
    strokePath(c, [[ax - 5.5, botY - 6.5], [ax, botY], [ax + 5.5, botY - 6.5]], palette.goldBright, arrowW);
  }
  badge(c, `${forceN.toFixed(0)} N weight`, 128, floorY + 20);

  // Large glass-covered cutaway magnifier dial
  const cx = 324;
  const cy = 152;
  const rad = 84;
  contactShadow(c, cx, cy + rad + 6, 58, 5, 0.28);

  c.save();
  // Brushed metallic outer bezel
  const gBezel = c.createLinearGradient(cx - rad, cy - rad, cx + rad, cy + rad);
  gBezel.addColorStop(0, '#36685b');
  gBezel.addColorStop(0.5, '#1d3c34');
  gBezel.addColorStop(1, '#2f5d51');
  c.fillStyle = gBezel;
  c.beginPath();
  c.arc(cx, cy, rad + 8, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = palette.gold;
  c.lineWidth = 2.4;
  c.stroke();

  // Warm cream dial face with subtle radial vignette
  const gFace = c.createRadialGradient(cx - 18, cy - 20, 8, cx, cy, rad);
  gFace.addColorStop(0, '#fffdf7');
  gFace.addColorStop(0.82, '#f5eedc');
  gFace.addColorStop(1, '#dfd5be');
  c.fillStyle = gFace;
  c.beginPath();
  c.arc(cx, cy, rad, 0, Math.PI * 2);
  c.fill();

  const angleFor = (kg: number) => Math.PI * (0.78 + 1.44 * clamp01(kg / 100));
  for (let kg = 0; kg <= 100; kg += 5) {
    const a = angleFor(kg);
    const major = kg % 20 === 0;
    const r0 = major ? rad - 16 : rad - 10;
    strokePath(
      c,
      [[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * (rad - 4), cy + Math.sin(a) * (rad - 4)]],
      major ? palette.ink : 'rgba(26, 47, 42, 0.42)',
      major ? 2.2 : 1.15,
    );
    if (major) {
      c.fillStyle = palette.ink;
      c.font = '700 10px system-ui, sans-serif';
      const lx = cx + Math.cos(a) * (rad - 27) - (kg === 100 ? 9 : kg === 0 ? 3 : 6);
      const ly = cy + Math.sin(a) * (rad - 27) + 3.5;
      c.fillText(String(kg), lx, ly);
    }
  }

  // Earth 64 kg phantom dashed needle
  const aE = angleFor(64);
  strokePath(c, [[cx, cy], [cx + Math.cos(aE) * 61, cy + Math.sin(aE) * 61]], 'rgba(26, 47, 42, 0.34)', 2, [4, 4]);

  // Active coral needle with drop shadow
  const aN = angleFor(currentReading);
  strokePath(c, [[cx + 1.5, cy + 2], [cx + Math.cos(aN) * 64 + 1.5, cy + Math.sin(aN) * 64 + 2]], 'rgba(0,0,0,0.18)', 4.5);
  strokePath(c, [[cx, cy], [cx + Math.cos(aN) * 65, cy + Math.sin(aN) * 65]], palette.coralDeep, 4.4);
  c.fillStyle = palette.ink;
  c.beginPath();
  c.arc(cx, cy, 7.5, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = palette.goldBright;
  c.beginPath();
  c.arc(cx, cy, 3.2, 0, Math.PI * 2);
  c.fill();

  // Digital odometer readout
  c.fillStyle = palette.ink;
  c.beginPath();
  c.roundRect(cx - 33, cy + 32, 66, 22, 4.5);
  c.fill();
  c.fillStyle = palette.creamWarm;
  c.font = '700 12.5px system-ui, sans-serif';
  const txt = `${currentReading.toFixed(1)} kg`;
  c.fillText(txt, cx - c.measureText(txt).width / 2, cy + 47.5);

  // Curved glass reflection sheen across top-left of dial
  c.fillStyle = 'rgba(255, 255, 255, 0.24)';
  c.beginPath();
  c.ellipse(cx - 24, cy - 32, 44, 18, -0.5, 0, Math.PI * 2);
  c.fill();
  c.restore();

  badge(
    c,
    isTrueMass ? 'LOCAL CALIBRATION' : 'EARTH CALIBRATION',
    cx,
    cy + rad + 22,
    isTrueMass ? palette.forest : '#8f3016',
    palette.creamWarm,
  );


}

/* -------------------------------------------------------------------------- */
/* 07 · GROCERY BAG ON SPRING HOOK                                            */
/* -------------------------------------------------------------------------- */
function drawSpring(c: CanvasRenderingContext2D, trial: Trial, earth: Trial, reveal: number) {
  const extCm = trial.sample(0).x;
  const stiffness = trial.sample(0).y;
  const earthExt = earth.sample(0).x;
  const beamY = 42;
  const floorY = 268;
  const restLen = 62;
  const pxPerCm = 3.1;
  // Reveal the equilibrium without predicting a transient overshoot.
  const settle = easeSmooth(reveal);
  const hookY = beamY + restLen + extCm * pxPerCm * settle;
  const earthHookY = beamY + restLen + earthExt * pxPerCm;
  const bagBottom = hookY + 62;
  const clearance = Math.max(0, floorY - bagBottom);
  const lowClearance = clearance < 14;

  // Overhead steel beam & brass eye hook
  const gBeam = c.createLinearGradient(0, beamY - 12, 0, beamY + 2);
  gBeam.addColorStop(0, '#2c4c44');
  gBeam.addColorStop(1, '#142622');
  c.fillStyle = gBeam;
  c.fillRect(154, beamY - 11, 172, 13);
  c.fillStyle = palette.goldBright;
  c.beginPath();
  c.arc(240, beamY + 2, 5.5, 0, Math.PI * 2);
  c.fill();

  // Floor line & clearance-responsive shadow
  strokePath(c, [[46, floorY], [434, floorY]], palette.ink, 3);
  const prox = 1 - clamp01(clearance / 140);
  contactShadow(c, 240, floorY + 2, 24 + prox * 24, 5, 0.16 + prox * 0.28);

  // Earth equilibrium reference line
  strokePath(c, [[118, earthHookY + 62], [362, earthHookY + 62]], 'rgba(255, 247, 223, 0.65)', 1.8, [5, 5]);
  badge(c, 'Earth level', 112, earthHookY + 62, 'rgba(24, 48, 42, 0.84)', palette.creamWarm);

  // 3D metallic helical coil spring (back loops darker bronze, front loops sunlit gold!)
  // Wire thickness directly visualizes stiffness k!
  const coils = 11;
  const wireW = 1.9 + clamp01((stiffness - 60) / 160) * 3.6;
  const span = Math.max(20, hookY - beamY - 8);
  for (let i = 0; i < coils; i++) {
    const y0 = beamY + 5 + (span * i) / coils;
    const yMid = beamY + 5 + (span * (i + 0.5)) / coils;
    const y1 = beamY + 5 + (span * (i + 1)) / coils;
    // Back loop (shadowed bronze)
    strokePath(c, [[226, y0], [254, yMid]], '#6b4c24', wireW);
    // Front loop (sunlit brass + specular glint)
    strokePath(c, [[254, yMid], [226, y1]], '#e8b95b', wireW);
    strokePath(c, [[252, yMid - 0.5], [228, y1 - 0.5]], '#fff3c9', Math.max(0.8, wireW * 0.3));
  }
  strokePath(c, [[240, beamY + 2], [226, beamY + 5]], '#e8b95b', wireW);
  strokePath(c, [[226, beamY + 5 + span], [240, hookY]], '#e8b95b', wireW);

  // Richly shaded kraft grocery bag with produce
  c.save();
  strokePath(c, [[222, hookY + 14], [240, hookY], [258, hookY + 14]], '#6b3f20', 3.2);
  // Baguette, leafy greens, and sunlit oranges
  const gBaguette = c.createLinearGradient(215, hookY - 4, 229, hookY + 14);
  gBaguette.addColorStop(0, '#f7c56e');
  gBaguette.addColorStop(1, '#b87228');
  c.fillStyle = gBaguette;
  c.beginPath();
  c.ellipse(222, hookY + 6, 7.2, 13.5, -0.28, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#4e9655';
  c.beginPath();
  c.arc(254, hookY + 8, 10.5, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#79bf72';
  c.beginPath();
  c.arc(251, hookY + 5, 5.5, 0, Math.PI * 2);
  c.fill();
  const gOrange = c.createRadialGradient(237, hookY + 8, 1, 239, hookY + 11, 8.5);
  gOrange.addColorStop(0, '#ffb45c');
  gOrange.addColorStop(1, '#d6681c');
  c.fillStyle = gOrange;
  c.beginPath();
  c.arc(239, hookY + 11, 8.2, 0, Math.PI * 2);
  c.fill();
  // Shaded kraft paper bag
  const gBag = c.createLinearGradient(210, hookY + 13, 270, hookY + 13);
  gBag.addColorStop(0, '#b57b42');
  gBag.addColorStop(0.45, '#dfa466');
  gBag.addColorStop(1, '#a66d37');
  fillPath(c, `M210 ${hookY + 13} H270 L266 ${bagBottom} H214 Z`, gBag);
  fillPath(c, `M210 ${hookY + 13} H270 L268 ${hookY + 23} H212 Z`, '#ecc08a');
  strokePath(c, [[210, hookY + 13], [270, hookY + 13], [266, bagBottom], [214, bagBottom], [210, hookY + 13]], palette.ink, 1.9);
  c.fillStyle = '#633719';
  c.font = '700 10px system-ui, sans-serif';
  c.fillText('3.0 kg', 226, hookY + 43);
  c.restore();

  // Floor-clearance warning glow if bag gets close to floor
  if (lowClearance) {
    c.save();
    c.fillStyle = 'rgba(217, 102, 54, 0.35)';
    c.fillRect(204, bagBottom, 72, Math.max(2, floorY - bagBottom));
    c.restore();
  }

  measureBracketV(c, 316, beamY + restLen, hookY, `+${extCm.toFixed(1)} cm`, 38, lowClearance ? '#ffb68a' : palette.goldBright);
  badge(c, `k = ${stiffness.toFixed(0)} N/m`, 154, (beamY + hookY) / 2);


}

/* -------------------------------------------------------------------------- */
/* 08 · LONG JUMP                                                             */
/* -------------------------------------------------------------------------- */
function drawJump(c: CanvasRenderingContext2D, trial: Trial, earth: Trial, seconds: number) {
  const map = (x: number, y: number): Pair => [76 + x * 106, 256 - y * 106];
  const [earthMarkX] = map(earth.measure, 0);
  const [landX] = map(trial.measure, 0);
  const tClamped = Math.min(seconds, trial.duration);
  const landed = seconds >= trial.duration;
  const afterLand = Math.max(0, seconds - trial.duration);
  const progress = clamp01(seconds / Math.max(0.01, trial.duration));
  const p = trial.sample(tClamped);
  const [sx, sy] = map(p.x, p.y);

  // Takeoff board & shaded sand pit
  c.fillStyle = palette.creamWarm;
  c.fillRect(58, 255, 22, 7);
  const gSand = c.createLinearGradient(0, 255, 0, 278);
  gSand.addColorStop(0, 'rgba(232, 200, 142, 0.92)');
  gSand.addColorStop(1, 'rgba(186, 149, 92, 0.92)');
  c.fillStyle = gSand;
  c.fillRect(82, 255, 366, 22);
  strokePath(c, [[52, 255], [452, 255]], palette.ink, 2.2);

  // Earth chalk target flag cleanly above Sam's head
  strokePath(c, [[earthMarkX, 150], [earthMarkX, 276]], palette.creamWarm, 2, [5, 4]);
  const wave = Math.sin(seconds * 5) * 1.8;
  fillPath(c, `M${earthMarkX} 150 L${earthMarkX + 19} ${156 + wave} L${earthMarkX} 162 Z`, palette.coral);
  badge(c, 'Earth mark', earthMarkX, 134, 'rgba(24, 48, 42, 0.86)', palette.creamWarm);

  // Earth reference dashed ribbon
  strokePath(c, sampleArc(earth, map), 'rgba(255, 247, 223, 0.48)', 1.8, [5, 5]);

  // Luminous progressive flight ribbon
  const activePts = sampleArc(trial, map, tClamped, 44);
  glowRibbon(c, activePts, palette.goldBright, palette.goldGlow, 2.6);

  for(let t=.1;t<tClamped;t+=.1){
    const pos=trial.sample(t), [x,y]=map(pos.x,pos.y);
    c.fillStyle='#fff5cf';
    c.beginPath();c.arc(x,y,3,0,Math.PI*2);c.fill();
  }
  // Altitude-responsive ground shadow
  const airFrac = clamp01(p.y / 0.6);
  contactShadow(c, sx, 260, 23 * (1 - airFrac * 0.45), 4.5, 0.32 * (1 - airFrac * 0.55));

  // Landing crater & explosive golden sand spray on touchdown!
  if (landed) {
    c.save();
    c.fillStyle = 'rgba(130, 96, 48, 0.55)';
    c.beginPath();
    c.ellipse(landX, 259, 18, 4, 0, 0, Math.PI * 2);
    c.fill();
    if (afterLand < 0.85) {
      const sp = easeOutCubic(afterLand / 0.65);
      c.globalAlpha = clamp01(1 - afterLand / 0.82);
      for (let i = 0; i < 11; i++) {
        const a = -Math.PI * (0.08 + (i / 10) * 0.84);
        const d = 10 + sp * (24 + (i % 3) * 10);
        const px = landX + Math.cos(a) * d;
        const py = 256 + Math.sin(a) * d + sp * sp * 18;
        c.fillStyle = i % 2 === 0 ? '#f5dca4' : '#d6ae69';
        c.beginPath();
        c.arc(px, py, 2.4 * (1 - sp * 0.35), 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }

  const diff = trial.measure - earth.measure;
  const isOnMark = Math.abs(diff) < 0.03;
  drawSam(c, sx, sy, {
    mood: landed ? (isOnMark ? 'happy' : 'surprised') : 'neutral',
    airborne: landed ? 0 : Math.sin(progress * Math.PI),
    crouch: landed ? Math.sin(Math.PI*clamp01(afterLand/.38)) * .85 : 0,
    lean: landed ? .32*Math.sin(Math.PI*clamp01(afterLand/.38)) : .18*Math.cos(progress*Math.PI/2),
    showShadow: false,
  });

  if (landed && !isOnMark) {
    measureBracketH(c, earthMarkX, landX, 284, `${diff > 0 ? '+' : ''}${diff.toFixed(2)} m`);
  }

}

/* -------------------------------------------------------------------------- */
/* 09 · GRAVITY-FED WATER TAP                                                 */
/* -------------------------------------------------------------------------- */
function drawTap(c: CanvasRenderingContext2D, trial: Trial, earth: Trial, seconds: number) {
  const head = trial.sample(0).x;
  const earthHead = earth.sample(0).x;
  const fill = trial.sample(seconds).y;
  const earthFill = clamp01(seconds / earth.duration);
  const outletY = 166;
  const pxPerMeter = 86;
  const waterSurfY = outletY - head * pxPerMeter;
  const earthSurfY = outletY - earthHead * pxPerMeter;
  const counterY = 254;
  const glassX = 266;
  const glassW = 50;
  const glassH = 56;
  const glassTop = counterY - glassH;
  const full = fill >= 1;
  const paceRatio = earth.duration / trial.duration;

  // Counter line & glass shadow
  strokePath(c, [[198, counterY], [456, counterY]], palette.ink, 3);
  contactShadow(c, glassX, counterY + 2, 24, 4, 0.3);

  // Brass wall rails behind the tank so hoisting up/down feels mechanical & grounded!
  for (const rx of [84, 154]) {
    strokePath(c, [[rx, 24], [rx, 152]], 'rgba(26, 47, 42, 0.42)', 4.5);
    strokePath(c, [[rx - 0.8, 24], [rx - 0.8, 152]], 'rgba(232, 198, 134, 0.5)', 1.2);
  }

  // Earth head dashed reference
  strokePath(c, [[52, earthSurfY], [188, earthSurfY]], 'rgba(255, 247, 223, 0.65)', 1.8, [5, 5]);

  // Riveted glass-front elevated tank with sloshing aqua water!
  const tankW = 94;
  const tankH = 44;
  const tankLeft = 72;
  const tankTop = waterSurfY - 14;
  c.save();
  const gTank = c.createLinearGradient(tankLeft, tankTop, tankLeft + tankW, tankTop);
  gTank.addColorStop(0, '#18332e');
  gTank.addColorStop(0.5, '#2b554c');
  gTank.addColorStop(1, '#18332e');
  c.fillStyle = gTank;
  c.beginPath();
  c.roundRect(tankLeft, tankTop, tankW, tankH, 6);
  c.fill();
  c.strokeStyle = palette.gold;
  c.lineWidth = 1.4;
  c.stroke();

  // Refracting aqua water inside sight-glass
  const gWater = c.createLinearGradient(0, waterSurfY, 0, tankTop + tankH - 4);
  gWater.addColorStop(0, '#55c6d4');
  gWater.addColorStop(1, palette.waterDeep);
  c.fillStyle = gWater;
  c.fillRect(tankLeft + 6, waterSurfY, tankW - 12, tankTop + tankH - waterSurfY - 5);
  // Subtle surface glint
  strokePath(c, [[tankLeft + 6, waterSurfY], [tankLeft + tankW - 6, waterSurfY]], palette.waterLight, 2.2);
  // Glass specular streak
  c.fillStyle = 'rgba(255, 255, 255, 0.16)';
  c.fillRect(tankLeft + 11, tankTop + 4, 8, tankH - 8);
  c.restore();

  badge(c, 'Earth 0.65 m', 216, earthSurfY, 'rgba(24, 48, 42, 0.86)', palette.creamWarm);
  measureBracketV(c, 52, waterSurfY, outletY, `${head.toFixed(2)} m`, 32);

  // 3D cylindrical-shaded copper feed pipe & brass valve
  strokePath(c, [[132, tankTop + tankH], [132, outletY - 12], [glassX, outletY - 12], [glassX, outletY]], '#7c4c22', 11);
  strokePath(c, [[132, tankTop + tankH], [132, outletY - 12], [glassX, outletY - 12], [glassX, outletY]], '#cf8d4a', 7.5);
  strokePath(c, [[131, tankTop + tankH], [131, outletY - 13.5], [glassX - 1, outletY - 13.5], [glassX - 1, outletY - 1]], '#f5cfa0', 2);
  strokePath(c, [[glassX - 11, outletY - 20], [glassX + 11, outletY - 20]], palette.coral, 4.2);

  // Luminous refracting water jet + splash crown + effervescent bubbles!
  const waterTopY = counterY - 3 - fill * (glassH - 6);
  if (!full) {
    const streamW = 2.6 + clamp01(paceRatio) * 3.2;
    strokePath(c, [[glassX, outletY + 2], [glassX, waterTopY]], 'rgba(169, 235, 240, 0.35)', streamW * 2.4);
    strokePath(c, [[glassX, outletY + 2], [glassX, waterTopY]], palette.water, streamW);
    strokePath(c, [[glassX - 0.8, outletY + 2], [glassX - 0.8, waterTopY]], palette.waterLight, 1.3);
    const dropSpeed = 80 * paceRatio;
    for (let i = 0; i < 5; i++) {
      const span = Math.max(8, waterTopY - outletY - 4);
      const dy = outletY + 3 + ((seconds * dropSpeed + (i * span) / 5) % span);
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(glassX, dy, 1.35, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Crystal-clear shaded glass tumbler + rising animated meniscus + Earth-pace ghost level!
  c.save();
  const fillPx = fill * (glassH - 6);
  const gFill = c.createLinearGradient(glassX - 20, counterY - fillPx, glassX + 20, counterY);
  gFill.addColorStop(0, 'rgba(85, 198, 212, 0.9)');
  gFill.addColorStop(1, 'rgba(29, 100, 117, 0.92)');
  c.fillStyle = gFill;
  c.fillRect(glassX - glassW / 2 + 4, counterY - 3 - fillPx, glassW - 8, fillPx);
  if (fillPx > 2) {
    c.fillStyle = palette.waterLight;
    c.beginPath();
    c.ellipse(glassX, counterY - 3 - fillPx, glassW / 2 - 4, 3.2, 0, 0, Math.PI * 2);
    c.fill();
    // Rising effervescent bubbles when filling!
    if (!full) {
      for (let i = 0; i < 4; i++) {
        const bp = (seconds * (1.8 + paceRatio) + i * 0.29) % 1;
        const bx = glassX + Math.sin(i * 2.7 + seconds * 5) * 11;
        const by = counterY - 5 - bp * Math.max(4, fillPx - 4);
        c.fillStyle = `rgba(255, 255, 255, ${(1 - bp) * 0.65})`;
        c.beginPath();
        c.arc(bx, by, 1.4, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  // Glowing golden Earth-pace ghost water level inside the glass!
  if (Math.abs(paceRatio - 1) > 0.03 && !full) {
    const earthY = counterY - 3 - earthFill * (glassH - 6);
    strokePath(c, [[glassX - glassW / 2 + 2, earthY], [glassX + glassW / 2 - 2, earthY]], palette.goldBright, 2.2, [4, 3]);
  }
  // Glass reflections & rim
  c.fillStyle = 'rgba(255, 255, 255, 0.22)';
  c.fillRect(glassX - glassW / 2 + 6, glassTop + 4, 5, glassH - 8);
  strokePath(
    c,
    [
      [glassX - glassW / 2 - 2, glassTop],
      [glassX - glassW / 2 + 3, counterY - 1],
      [glassX + glassW / 2 - 3, counterY - 1],
      [glassX + glassW / 2 + 2, glassTop],
    ],
    palette.creamWarm,
    3,
  );
  // 1-second graduation ticks
  for (let t = 1; t < trial.duration; t++) {
    const ty = counterY - 3 - trial.sample(t).y * (glassH - 6);
    strokePath(c, [[glassX + glassW / 2 + 2, ty], [glassX + glassW / 2 + 9, ty]], palette.goldBright, 1.5);
  }
  c.restore();

  // Shaded Maya waiting beside the tap
  const mood: Mood = full ? 'happy' : paceRatio < 0.92 ? 'impatient' : 'happy';
  drawMaya(c, 376, 266, {
    mood,
    facing: -1,
    armMode: !full && paceRatio < 0.92 ? 'watch' : 'relaxed',
  });
  contactShadow(c, 376, 268, 22, 4.5);

  const elapsed = Math.min(seconds, trial.duration);
  badge(c, `${elapsed.toFixed(1)} s / ${trial.duration.toFixed(1)} s`, glassX, counterY + 18);


}

/* -------------------------------------------------------------------------- */
/* 10 · COUNTERWEIGHT CABINET DOOR                                            */
/* -------------------------------------------------------------------------- */
function drawDoor(c: CanvasRenderingContext2D, trial: Trial, earth: Trial, reveal: number) {
  const netTorque = trial.sample(0).x;
  const massKg = trial.sample(0).y;
  const closes = netTorque > 0;
  const eased = easeOutCubic(reveal);

  const targetOpen = Math.abs(netTorque) < 0.00055 ? 0.55 : closes ? 0 : 1;
  const openFrac = 0.55 + (targetOpen - 0.55) * eased;
  const angle = openFrac * 1.25;

  const cabX = 94;
  const cabY = 64;
  const cabW = 154;
  const cabH = 144;
  contactShadow(c, cabX + cabW / 2, cabY + cabH + 10, 78, 5, 0.25);

  // Shaded wall cabinet frame & warm interior
  c.save();
  const gFrame = c.createLinearGradient(cabX, cabY, cabX + cabW, cabY + cabH);
  gFrame.addColorStop(0, '#2c544b');
  gFrame.addColorStop(1, '#18302b');
  c.fillStyle = gFrame;
  c.fillRect(cabX, cabY, cabW, cabH);
  const gIn = c.createLinearGradient(cabX, cabY, cabX, cabY + cabH);
  gIn.addColorStop(0, '#4f3b2e');
  gIn.addColorStop(1, '#785e49');
  c.fillStyle = gIn;
  c.fillRect(cabX + 10, cabY + 10, cabW - 20, cabH - 20);
  // Shelf & shaded ceramic bowls/jars
  c.fillStyle = '#e3c7a2';
  c.fillRect(cabX + 10, cabY + 67, cabW - 20, 5.5);
  c.fillStyle = palette.gold;
  c.beginPath();
  c.arc(cabX + 56, cabY + 58, 10.5, 0, Math.PI, false);
  c.fill();
  c.fillStyle = '#fcf3dc';
  c.beginPath();
  c.roundRect(cabX + 92, cabY + 34, 19, 33, 4.5);
  c.fill();
  c.fillStyle = palette.aqua;
  c.beginPath();
  c.roundRect(cabX + 46, cabY + 89, 23, 31, 5.5);
  c.fill();
  c.restore();

  // Glowing coiled opening spring on left (glows coral when winning!)
  const edgeX = cabX + 8 + (cabW - 16) * Math.cos(angle);
  const springEndX = cabX + 12 + (edgeX - cabX - 12) * 0.45;
  const springPts: Pair[] = [[cabX + 8, cabY + 115]];
  for (let i = 1; i < 8; i++) {
    springPts.push([cabX + 8 + ((springEndX - cabX - 8) * i) / 8, cabY + 115 + (i % 2 ? -5.5 : 5.5)]);
  }
  springPts.push([springEndX, cabY + 115]);
  if (!closes) strokePath(c, springPts, palette.coralGlow, 7);
  strokePath(c, springPts, !closes ? '#ff9f6e' : '#e08b5a', 2.4);

  // 3D sunlit paneled wooden cabinet door
  const doorW = Math.max(10, edgeX - (cabX + 8));
  c.save();
  const gDoor = c.createLinearGradient(cabX + 8, cabY, edgeX, cabY);
  gDoor.addColorStop(0, '#9c6741');
  gDoor.addColorStop(0.55, '#c99063');
  gDoor.addColorStop(1, '#a9724a');
  c.fillStyle = gDoor;
  c.fillRect(cabX + 8, cabY + 6, doorW, cabH - 12);
  if (doorW > 26) {
    c.strokeStyle = '#7d4d2c';
    c.lineWidth = 2;
    c.strokeRect(cabX + 16, cabY + 16, doorW - 16, cabH - 32);
  }
  c.strokeStyle = palette.creamWarm;
  c.lineWidth = 2;
  c.strokeRect(cabX + 8, cabY + 6, doorW, cabH - 12);
  // Brass knob with glint
  c.fillStyle = palette.goldBright;
  c.beginPath();
  c.arc(edgeX - 7, cabY + cabH / 2, 4.2, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Machined brass pulley wheel & braided cord
  const pulleyX = 322;
  const pulleyY = 86;
  const weightY = 148 + (1 - openFrac) * 44;
  strokePath(c, [[edgeX, pulleyY], [pulleyX, pulleyY], [pulleyX, weightY]], palette.goldBright, 2.8);
  c.save();
  const gPulley = c.createRadialGradient(pulleyX - 3, pulleyY - 3, 1, pulleyX, pulleyY, 11);
  gPulley.addColorStop(0, '#3a665a');
  gPulley.addColorStop(1, '#162b26');
  c.fillStyle = gPulley;
  c.beginPath();
  c.arc(pulleyX, pulleyY, 11, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = palette.gold;
  c.lineWidth = 2.2;
  c.stroke();
  const spokeA = openFrac * 4.5;
  strokePath(
    c,
    [
      [pulleyX - Math.cos(spokeA) * 7.5, pulleyY - Math.sin(spokeA) * 7.5],
      [pulleyX + Math.cos(spokeA) * 7.5, pulleyY + Math.sin(spokeA) * 7.5],
    ],
    palette.creamWarm,
    1.6,
  );
  c.restore();

  // Beveled cast-iron counterweight scaled with mass
  const wSize = 27 * Math.sqrt(massKg / 1.2);
  c.save();
  const gWeight = c.createLinearGradient(pulleyX - wSize / 2, weightY, pulleyX + wSize / 2, weightY + wSize);
  gWeight.addColorStop(0, '#3a5750');
  gWeight.addColorStop(0.5, '#1e332e');
  gWeight.addColorStop(1, '#12201d');
  c.fillStyle = gWeight;
  c.beginPath();
  c.roundRect(pulleyX - wSize / 2, weightY, wSize, wSize, 4.5);
  c.fill();
  c.strokeStyle = palette.goldBright;
  c.lineWidth = 1.6;
  c.stroke();
  c.fillStyle = palette.creamWarm;
  c.font = '700 9.5px system-ui, sans-serif';
  const mLabel = `${massKg.toFixed(1)}kg`;
  c.fillText(mLabel, pulleyX - c.measureText(mLabel).width / 2, weightY + wSize / 2 + 3.5);
  c.restore();

  // Visual Torque Tug-of-War Balance Bar at bottom!
  const closeTorque = netTorque + 0.85;
  const barX = 96;
  const barY = 258;
  const barW = 288;
  const share = clamp01(0.85 / (0.85 + Math.max(0.01, closeTorque)));
  c.save();
  c.fillStyle = '#9e381b';
  c.beginPath();
  c.roundRect(barX, barY, barW * share, 10, [5, 0, 0, 5]);
  c.fill();
  c.fillStyle = palette.forest;
  c.beginPath();
  c.roundRect(barX + barW * share, barY, barW * (1 - share), 10, [0, 5, 5, 0]);
  c.fill();
  // Center 50% threshold notch
  strokePath(c, [[barX + barW / 2, barY - 4], [barX + barW / 2, barY + 14]], palette.creamWarm, 2);
  c.restore();

  badge(c, `Spring: 0.85 N·m`, 144, 242, 'rgba(148, 50, 22, 0.92)', palette.creamWarm);
  badge(c, `Weight: ${closeTorque.toFixed(2)} N·m`, 334, 242, 'rgba(32, 74, 62, 0.94)', palette.creamWarm);



}

export function illustrate(
  c: CanvasRenderingContext2D,
  scene: GravityScene,
  trial: Trial,
  seconds: number,
  reveal: number,
) {
  c.clearRect(0, 0, 480, 300);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const earth = scene.trial(earthGravity, false);
  c.save();
  // Fill the frame with the apparatus while keeping the same scale in both views.
  const zoom = {swing:1.07, jump:1.06, step:1.08, scale:1.09, spring:1.05, door:1.06, coffee:1.04, tap:1.03, bike:1, shot:1}[scene.id];
  c.translate(240, 155);
  c.scale(zoom, zoom);
  c.translate(-240, -155);
  switch (scene.id) {
    case 'shot':
      paintBasketball(c, trial, seconds, earth);
      break;
    case 'coffee':
      drawCoffee(c, trial, seconds);
      break;
    case 'swing':
      drawSwing(c, trial, earth, seconds);
      break;
    case 'step':
      drawStep(c, trial, earth, seconds);
      break;
    case 'bike':
      drawBike(c, trial, earth, seconds);
      break;
    case 'scale':
      drawScale(c, trial, earth, reveal);
      break;
    case 'spring':
      drawSpring(c, trial, earth, reveal);
      break;
    case 'jump':
      drawJump(c, trial, earth, seconds);
      break;
    case 'tap':
      drawTap(c, trial, earth, seconds);
      break;
    case 'door':
      drawDoor(c, trial, earth, reveal);
      break;
  }
  c.restore();
}

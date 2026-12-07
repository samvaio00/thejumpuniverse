import { paintBasketball } from './basketballAnimation';
import {
  badge,
  calloutPill,
  clamp01,
  contactShadow,
  drawJo,
  drawMaya,
  drawSam,
  easeOutBack,
  easeOutCubic,
  easeSmooth,
  fillPath,
  measureBracketH,
  measureBracketV,
  palette,
  strokePath,
  type Mood,
} from './drawing';
import { earthGravity } from '../science/basketball';
import type { GravityScene, Trial } from './scenes';

type Pair = [number, number];

function drawArc(
  c: CanvasRenderingContext2D,
  trial: Trial,
  map: (x: number, y: number) => Pair,
  options: { color: string; width: number; dash?: number[]; upto?: number },
) {
  const maxT = options.upto ?? trial.duration;
  if (maxT <= 0) return;
  const steps = 44;
  const points: Pair[] = Array.from({ length: steps + 1 }, (_, i) => {
    const p = trial.sample((maxT * i) / steps);
    return map(p.x, p.y);
  });
  strokePath(c, points, options.color, options.width, options.dash);
}

function drawCoffee(c: CanvasRenderingContext2D, trial: Trial, earth: Trial, seconds: number, reveal: number) {
  const map = (x: number, y: number): Pair => [184 + x * 620, 232 - y * 620];
  const end = trial.sample(trial.duration);
  const targetX = end.x - trial.measure / 100;
  const [mugX, mugTop] = map(targetX, 0);
  const [landX, landY] = map(end.x, 0);
  const counterY = 262;
  const missCm = trial.measure;
  const hitsMug = Math.abs(missCm) <= 2.2;
  const mood: Mood = hitsMug ? 'happy' : 'surprised';

  // Countertop ledge shadow
  contactShadow(c, 152, counterY + 2, 34, 5, 0.3);
  contactShadow(c, mugX, counterY + 2, 22, 4.5, 0.28);

  // Jo standing behind the machine watching the pour
  drawJo(c, 92, 272, {
    mood,
    facing: 1,
    lean: hitsMug ? 0.02 : 0.08,
    armTarget: hitsMug ? [34, -76] : [42, -92],
  });

  // Illustrated coffee dispenser matching the homepage aesthetic
  c.save();
  // Machine body
  fillPath(c, 'M126 78 Q126 68 136 68 H172 Q182 68 182 78 V262 H126 Z', '#25564e');
  strokePath(c, [[126, 78], [126, 262], [182, 262], [182, 78]], palette.ink, 2.5);
  // Warm cream dial panel
  c.fillStyle = '#f0e4c6';
  c.beginPath();
  c.roundRect(133, 78, 42, 38, 4);
  c.fill();
  c.strokeStyle = palette.ink;
  c.lineWidth = 2;
  c.stroke();
  // Gauge circle
  c.fillStyle = '#e49059';
  c.beginPath();
  c.arc(146, 97, 7, 0, Math.PI * 2);
  c.fill();
  strokePath(c, [[146, 97], [149, 92]], palette.ink, 1.8);
  // Base plate
  c.fillStyle = '#1c403a';
  c.fillRect(120, 254, 68, 9);
  // Brass horizontal spout
  c.fillStyle = '#d8c8a2';
  c.fillRect(172, 91, 14, 10);
  c.strokeStyle = palette.ink;
  c.lineWidth = 2;
  c.strokeRect(172, 91, 14, 10);
  c.restore();

  // Subtle dashed Earth reference trajectory
  drawArc(c, earth, map, { color: 'rgba(255, 244, 214, 0.55)', width: 1.8, dash: [5, 5] });

  // Spill puddle on countertop if missing the mug
  const spillGrowth = easeOutCubic(clamp01((seconds / Math.max(0.01, trial.duration)) * 0.9));
  if (!hitsMug) {
    const puddleRx = 8 + spillGrowth * 24;
    c.save();
    c.fillStyle = 'rgba(72, 37, 20, 0.84)';
    c.beginPath();
    c.ellipse(landX, counterY - 1, puddleRx, 5.2, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(180, 128, 86, 0.45)';
    c.beginPath();
    c.ellipse(landX - puddleRx * 0.28, counterY - 2.2, puddleRx * 0.4, 1.8, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  // Ceramic mug
  c.save();
  // Handle
  strokePath(
    c,
    [[mugX + 15, mugTop + 6], [mugX + 24, mugTop + 8], [mugX + 24, mugTop + 21], [mugX + 14, mugTop + 23]],
    palette.creamWarm,
    4.5,
  );
  strokePath(
    c,
    [[mugX + 15, mugTop + 6], [mugX + 24, mugTop + 8], [mugX + 24, mugTop + 21], [mugX + 14, mugTop + 23]],
    palette.ink,
    1.8,
  );
  // Mug body
  fillPath(
    c,
    `M${mugX - 16} ${mugTop} H${mugX + 16} L${mugX + 14} ${counterY - 1} Q${mugX} ${counterY + 4} ${mugX - 14} ${counterY - 1} Z`,
    '#fcf0ce',
  );
  strokePath(
    c,
    [[mugX - 16, mugTop], [mugX - 14, counterY - 1], [mugX + 14, counterY - 1], [mugX + 16, mugTop]],
    palette.ink,
    2,
  );
  // Rim & coffee surface inside mug
  c.fillStyle = hitsMug ? palette.coffee : '#402c24';
  c.beginPath();
  c.ellipse(mugX, mugTop + 1, 15.5, 4.2, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = palette.ink;
  c.lineWidth = 1.6;
  c.stroke();
  c.restore();

  // Continuous glossy coffee stream (drawn progressively then streaming)
  const frontT = Math.min(trial.duration, seconds * 1.35);
  const streamPts: Pair[] = [];
  const steps = 36;
  for (let i = 0; i <= steps; i++) {
    const t = (frontT * i) / steps;
    const pt = trial.sample(t);
    const [sx, sy] = map(pt.x, pt.y);
    // If missing mug, continue the stream down to the countertop surface
    streamPts.push([sx, sy]);
  }
  if (!hitsMug && frontT >= trial.duration - 0.001) {
    // Extend from mug-top plane down to countertop along tangent
    const vx = 0.65;
    const vy = (2 * 0.22) / trial.duration;
    const extraDt = 0.028;
    const ext = map(end.x + vx * extraDt, -vy * extraDt);
    streamPts.push([ext[0], Math.min(counterY - 1, ext[1])]);
  }
  strokePath(c, streamPts, 'rgba(255, 241, 198, 0.7)', 6.5);
  strokePath(c, streamPts, palette.coffee, 3.8);
  // Animated specular flow beads along the stream
  for (let i = 0; i < 8; i++) {
    const phase = (seconds * 1.4 + i / 8) % 1;
    const t = phase * frontT;
    const pt = trial.sample(t);
    const [dx, dy] = map(pt.x, pt.y);
    c.fillStyle = '#d9a476';
    c.beginPath();
    c.arc(dx, dy, 1.5, 0, Math.PI * 2);
    c.fill();
  }

  // Splash droplets or steam wisps at landing point
  if (frontT >= trial.duration * 0.92) {
    const splashY = hitsMug ? mugTop : counterY - 2;
    const splashX = hitsMug ? mugX : landX;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI * 0.15 - (i / 4) * Math.PI * 0.7;
      const pulse = (seconds * 4.2 + i * 0.31) % 1;
      const dist = (hitsMug ? 7 : 18) * pulse;
      const sx = splashX + Math.cos(a) * dist;
      const sy = splashY + Math.sin(a) * dist + pulse * pulse * 10;
      c.fillStyle = hitsMug ? palette.coffeeLight : palette.coffee;
      c.globalAlpha = 1 - pulse;
      c.beginPath();
      c.arc(sx, sy, hitsMug ? 1.5 : 2.3, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    // Steam wisps above mug if coffee lands inside
    if (hitsMug) {
      for (let i = -1; i <= 1; i++) {
        const wave = Math.sin(seconds * 3.5 + i * 1.8) * 3;
        strokePath(
          c,
          [
            [mugX + i * 6, mugTop - 8],
            [mugX + i * 6 + wave, mugTop - 22],
            [mugX + i * 6 - wave * 0.7, mugTop - 36],
          ],
          'rgba(255, 250, 238, 0.55)',
          1.8,
        );
      }
    }
  }

  // Offset measurement bracket & editorial callout
  if (!hitsMug && reveal > 0.35) {
    measureBracketH(
      c,
      mugX,
      landX,
      counterY + 18,
      `${missCm > 0 ? '+' : ''}${missCm.toFixed(1)} cm`,
      palette.goldBright,
    );
  }
  const caption = hitsMug
    ? 'Right in the mug.'
    : missCm > 0
      ? 'Sailed right past the mug.'
      : 'Dropped short on the counter.';
  calloutPill(c, caption, 200, 18, clamp01((reveal - 0.15) * 2), hitsMug ? 'good' : 'alert');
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

  // Ground shadows under A-frame posts and Maya
  contactShadow(c, 114, 272, 16, 4);
  contactShadow(c, 366, 272, 16, 4);
  contactShadow(c, seatX, 272, 22, 4.5, 0.22);

  // Sturdy A-frame swing set
  strokePath(c, [[114, 272], [156, pivotY], [324, pivotY], [366, 272]], palette.ink, 9);
  strokePath(c, [[116, 272], [157, pivotY + 2]], '#355c52', 3);
  strokePath(c, [[364, 272], [323, pivotY + 2]], '#355c52', 3);
  strokePath(c, [[156, pivotY], [324, pivotY]], '#355c52', 3.5);
  // Top pivot bracket
  c.fillStyle = palette.gold;
  c.beginPath();
  c.arc(pivotX, pivotY, 5.5, 0, Math.PI * 2);
  c.fill();

  // Sweep arc guide for current chain length
  c.save();
  c.strokeStyle = 'rgba(255, 228, 163, 0.35)';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(pivotX, pivotY, length * scale, Math.PI / 2 - 0.28, Math.PI / 2 + 0.28);
  c.stroke();
  c.restore();

  // Live Earth-rhythm ghost pendulum (so lag/speed difference is unmistakable!)
  const ratioT = trial.duration / earth.duration;
  const isSynced = Math.abs(ratioT - 1) < 0.02;
  if (!isSynced) {
    strokePath(c, [[pivotX, pivotY], [ghostX, ghostY]], 'rgba(255, 247, 223, 0.5)', 2, [5, 5]);
    c.save();
    c.strokeStyle = 'rgba(255, 247, 223, 0.72)';
    c.fillStyle = 'rgba(255, 247, 223, 0.22)';
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(ghostX, ghostY, 8, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
    badge(c, 'Earth pace', ghostX, ghostY + 20, 'rgba(32, 54, 49, 0.72)', palette.creamWarm);
  }

  // Earth chain-length reference tick
  const earthBottomY = pivotY + earthLen * scale;
  strokePath(c, [[pivotX - 30, earthBottomY], [pivotX + 30, earthBottomY]], 'rgba(255, 247, 223, 0.5)', 1.6, [4, 4]);

  // Linked chain from pivot to seat
  strokePath(c, [[pivotX, pivotY], [seatX, seatY]], '#d8d5c5', 3.2);
  const links = Math.max(4, Math.round((length * scale) / 14));
  for (let i = 1; i < links; i++) {
    const lx = pivotX + ((seatX - pivotX) * i) / links;
    const ly = pivotY + ((seatY - pivotY) * i) / links;
    c.fillStyle = palette.ink;
    c.beginPath();
    c.arc(lx, ly, 1.3, 0, Math.PI * 2);
    c.fill();
  }

  // Expressive Maya seated on the swing, leaning & trailing ponytail with motion
  const vel = -Math.sin((2 * Math.PI * seconds) / trial.duration);
  c.save();
  c.translate(seatX, seatY);
  c.rotate(-angle * 0.75);
  // Wooden seat
  strokePath(c, [[-17, 0], [17, 0]], '#8c5332', 6.5);
  strokePath(c, [[-16, -1.5], [16, -1.5]], '#c48653', 2);
  // Legs kicking slightly with swing velocity
  const kick = vel * 7;
  strokePath(c, [[3, -4], [19, 3 - kick * 0.5], [27 + kick, 14 - kick * 0.3]], '#345d70', 7.5);
  strokePath(c, [[25 + kick, 14 - kick * 0.3], [33 + kick, 13 - kick * 0.3]], palette.creamWarm, 4.5);
  // Torso
  fillPath(c, 'M-9 -32 Q0 -36 9 -32 L10 -3 Q0 0 -10 -3 Z', '#d45c43');
  strokePath(c, [[-8, -18], [8, -18]], '#f3d7a0', 2.8);
  // Head & trailing ponytail
  c.save();
  c.translate(-2, -44);
  strokePath(c, [[-7, -3], [-15 - vel * 6, 1 + Math.abs(vel) * 3], [-20 - vel * 9, 8]], palette.hair, 4.5);
  c.fillStyle = palette.skin;
  c.beginPath();
  c.ellipse(0, 0, 8.2, 9.2, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = palette.hair;
  c.beginPath();
  c.ellipse(-1.5, -5, 8.5, 5.5, -0.15, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = palette.ink;
  c.beginPath();
  c.arc(4.5, -1, 1.3, 0, Math.PI * 2);
  c.fill();
  strokePath(c, [[2.5, 4], [5, 5.8], [7, 4.2]], palette.ink, 1.2);
  c.restore();
  // Arms holding chain
  strokePath(c, [[-2, -28], [6, -22], [1, -34]], '#d45c43', 5);
  c.restore();

  // Chain length badge if adapted
  if (Math.abs(length - earthLen) > 0.05) {
    measureBracketV(c, 190, pivotY, pivotY + length * scale, `${length.toFixed(2)} m`, -34, palette.goldBright);
  }

  const caption = isSynced
    ? 'Right back in Earth’s rhythm.'
    : ratioT > 1
      ? 'Drifting behind Earth’s beat.'
      : 'Snappy — faster than Earth.';
  calloutPill(c, caption, 16, 14, 1, isSynced ? 'good' : 'neutral');
}

function drawStep(c: CanvasRenderingContext2D, trial: Trial, earth: Trial, seconds: number) {
  const groundY = 256;
  const pxPerMeter = 235;
  const height = trial.sample(0).x;
  const earthH = earth.sample(0).x;
  const ledgeY = groundY - height * pxPerMeter;
  const earthLedgeY = groundY - earthH * pxPerMeter;

  // Sidewalk line
  strokePath(c, [[24, groundY], [456, groundY]], palette.ink, 3);

  // Illustrated sandstone stoop
  c.save();
  c.fillStyle = '#c49674';
  c.fillRect(52, ledgeY, 152, groundY - ledgeY);
  // Subtle stone shadow & bevel
  c.fillStyle = '#9e7052';
  c.fillRect(52, ledgeY + 12, 152, Math.max(0, groundY - ledgeY - 12));
  c.fillStyle = '#e5cfa9';
  c.fillRect(48, ledgeY, 160, 10);
  c.strokeStyle = palette.ink;
  c.lineWidth = 2.2;
  c.strokeRect(52, ledgeY, 152, groundY - ledgeY);
  c.strokeRect(48, ledgeY, 160, 10);
  c.restore();

  // Earth 24 cm dashed reference line
  strokePath(c, [[214, earthLedgeY], [358, earthLedgeY]], 'rgba(255, 247, 223, 0.72)', 1.8, [5, 5]);
  badge(c, 'Earth 24 cm', 350, earthLedgeY - 12, 'rgba(32, 54, 49, 0.78)', palette.creamWarm);

  // Height bracket on left of stoop
  measureBracketV(c, 34, ledgeY, groundY, `${(height * 100).toFixed(0)} cm`, 28, palette.goldBright);

  // Equal-time stroboscopic drop dots
  const tClamped = Math.min(seconds, trial.duration);
  for (let t = 0.04; t < tClamped; t += 0.04) {
    const sy = groundY - trial.sample(t).y * pxPerMeter;
    c.fillStyle = palette.goldBright;
    c.beginPath();
    c.arc(286, sy, 2.3, 0, Math.PI * 2);
    c.fill();
  }

  // Maya stepping off -> falling -> landing impact
  const p = trial.sample(tClamped);
  const progress = clamp01(seconds / Math.max(0.01, trial.duration));
  const landed = seconds >= trial.duration;
  const afterLanding = Math.max(0, seconds - trial.duration);
  const impactRatio = trial.measure / earth.measure;
  const impactBounce = landed ? Math.exp(-afterLanding * 9) * Math.sin(afterLanding * 24) : 0;
  const landingSquash = landed ? Math.exp(-afterLanding * 6) * clamp01(impactRatio * 0.65) : 0;

  const mayaX = 212 + 74 * easeOutCubic(progress);
  const mayaFeetY = groundY - p.y * pxPerMeter;

  // Dynamic shadow shrinks when airborne
  const airFraction = clamp01(p.y / 0.5);
  contactShadow(c, mayaX, groundY + 2, 22 * (1 - airFraction * 0.45), 4.5, 0.3 * (1 - airFraction * 0.5));

  // Impact dust puffs & subtle shock rings on landing (scaled to landing speed!)
  if (landed && afterLanding < 0.75) {
    const puff = easeOutCubic(afterLanding / 0.55);
    const alpha = clamp01(1 - afterLanding / 0.7);
    const spread = 12 + 30 * impactRatio * puff;
    c.save();
    c.globalAlpha = alpha * 0.75;
    c.fillStyle = '#efe2c6';
    for (const dir of [-1, 1]) {
      c.beginPath();
      c.arc(mayaX + dir * spread, groundY - 4 - puff * 6 * impactRatio, 4 + 5 * impactRatio * (1 - puff * 0.4), 0, Math.PI * 2);
      c.fill();
    }
    if (impactRatio > 1.08) {
      c.strokeStyle = palette.goldBright;
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(mayaX, groundY, spread * 1.15, 5, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  }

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
    crouch: Math.max(0, landingSquash + Math.abs(impactBounce) * 0.15),
    stride: landed ? 0.1 : Math.sin(progress * Math.PI) * 0.65,
    ponytailAngle: landed ? -0.15 : -0.65 * progress,
    armMode: landed ? 'relaxed' : 'balance',
  });

  // Vertical landing-speed gauge on right side
  const gaugeX = 424;
  const gaugeTop = 94;
  const gaugeH = 146;
  const maxSpeed = 3.2;
  c.save();
  c.fillStyle = 'rgba(24, 53, 47, 0.78)';
  c.beginPath();
  c.roundRect(gaugeX - 9, gaugeTop, 18, gaugeH, 6);
  c.fill();
  const currentSpeed = landed ? trial.measure : (trial.measure * progress);
  const fillH = clamp01(currentSpeed / maxSpeed) * (gaugeH - 8);
  c.fillStyle = impactRatio > 1.08 ? palette.coral : impactRatio < 0.92 ? palette.aqua : palette.gold;
  c.beginPath();
  c.roundRect(gaugeX - 5, gaugeTop + gaugeH - 4 - fillH, 10, fillH, 4);
  c.fill();
  // Earth speed tick
  const earthTickY = gaugeTop + gaugeH - 4 - (earth.measure / maxSpeed) * (gaugeH - 8);
  strokePath(c, [[gaugeX - 14, earthTickY], [gaugeX + 14, earthTickY]], palette.creamWarm, 2);
  badge(c, `${trial.measure.toFixed(2)} m/s`, gaugeX - 4, gaugeTop - 13);
  c.restore();

  const caption = Math.abs(impactRatio - 1) < 0.03
    ? 'Same Earth landing impact.'
    : impactRatio < 1
      ? 'Soft, floaty touchdown.'
      : 'Knees definitely felt that.';
  calloutPill(c, caption, 16, 14, landed ? easeSmooth(afterLanding * 3 + 0.35) : 0.35, Math.abs(impactRatio - 1) < 0.03 ? 'good' : impactRatio > 1 ? 'alert' : 'neutral');
}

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
  const overshoot = trial.measure;

  // Road surface accent strip & crosswalk stop line
  c.save();
  c.fillStyle = 'rgba(24, 53, 47, 0.42)';
  c.fillRect(18, roadY, 444, 24);
  strokePath(c, [[18, roadY], [462, roadY]], palette.creamWarm, 2.5);
  // Stop line chalk & upright sign marker
  strokePath(c, [[stopX, 168], [stopX, roadY + 22]], palette.creamWarm, 2.4, [6, 5]);
  // Mini stop sign octagon
  c.fillStyle = '#b9442a';
  c.strokeStyle = palette.creamWarm;
  c.lineWidth = 1.8;
  c.beginPath();
  c.arc(stopX, 156, 13, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = palette.creamWarm;
  c.font = '700 8px system-ui, sans-serif';
  c.fillText('STOP', stopX - 11, 159);
  c.restore();

  // Overshoot danger zone highlight on pavement if bike crosses stop line
  if (bikeX > stopX + 2) {
    c.save();
    c.fillStyle = 'rgba(216, 108, 57, 0.45)';
    c.fillRect(stopX, roadY + 2, bikeX - stopX, 20);
    c.restore();
  }

  // Brake mark on pavement
  strokePath(c, [[startX, roadY - 6], [startX, roadY + 20]], palette.goldBright, 3);
  badge(c, 'BRAKE', startX, roadY + 32, 'rgba(24, 53, 47, 0.9)', palette.goldBright);

  // Progressive tire skid trail from brake mark to rear wheel
  const rearWheelX = bikeX - 48;
  if (bikeX > startX + 4) {
    strokePath(
      c,
      [[Math.max(24, startX - 24), roadY - 2], [Math.max(24, rearWheelX), roadY - 2]],
      'rgba(24, 35, 32, 0.65)',
      3.5,
      [8, 4],
    );
  }

  // Contact shadow under bike
  contactShadow(c, bikeX - 24, roadY + 2, 42, 5, 0.34);

  // Illustrated city bicycle (rear wheel at bikeX - 48, front wheel at bikeX)
  const wheelY = roadY - 18;
  const spin = p.x * 6.5;
  for (const wx of [bikeX - 48, bikeX]) {
    c.save();
    c.strokeStyle = palette.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(wx, wheelY, 16, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = palette.creamWarm;
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(wx, wheelY, 13, 0, Math.PI * 2);
    c.stroke();
    for (let s = 0; s < 3; s++) {
      const a = spin + (s * Math.PI) / 3;
      strokePath(
        c,
        [[wx - Math.cos(a) * 12, wheelY - Math.sin(a) * 12], [wx + Math.cos(a) * 12, wheelY + Math.sin(a) * 12]],
        'rgba(32, 54, 49, 0.6)',
        1.2,
      );
    }
    c.fillStyle = palette.gold;
    c.beginPath();
    c.arc(wx, wheelY, 3, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  // Frame & fork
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
    3.4,
  );
  // Handlebars & saddle
  strokePath(c, [[bikeX - 9, wheelY - 34], [bikeX - 4, wheelY - 34], [bikeX - 6, wheelY - 25]], palette.ink, 3);
  strokePath(c, [[bikeX - 34, wheelY - 29], [bikeX - 23, wheelY - 29]], palette.ink, 4.5);

  // Jo riding the bike (leaning back while braking!)
  const leanBack = speedRatio * 0.14;
  c.save();
  c.translate(bikeX - 28, wheelY - 29);
  c.rotate(-leanBack);
  // Leg on pedal
  strokePath(c, [[0, 2], [9, 14], [10, 28]], '#1c3a3e', 6.5);
  // Torso (teal jacket)
  strokePath(c, [[-1, 0], [11, -24]], palette.teal, 13);
  // Trailing scarf while moving
  if (speedRatio > 0.08) {
    const flutter = Math.sin(seconds * 18) * 3;
    strokePath(c, [[7, -22], [-6 - speedRatio * 14, -22 + flutter], [-14 - speedRatio * 18, -18 - flutter]], palette.gold, 4);
  }
  // Head & warm ochre helmet
  c.fillStyle = palette.skinLight;
  c.beginPath();
  c.arc(16, -34, 8, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#e5a43e';
  c.beginPath();
  c.arc(15, -37, 9.2, Math.PI, Math.PI * 2.05);
  c.fill();
  // Eye
  c.fillStyle = palette.ink;
  c.beginPath();
  c.arc(20, -34, overshoot > 0.1 && stopped ? 2 : 1.3, 0, Math.PI * 2);
  c.fill();
  // Arms gripping handlebars
  strokePath(c, [[10, -21], [17, -11], [22, -5]], palette.teal, 5);
  c.restore();

  // Motion lines behind bike while still braking
  if (speedRatio > 0.12) {
    for (let i = 0; i < 3; i++) {
      const ly = wheelY - 38 + i * 16;
      const len = 10 + speedRatio * 20;
      strokePath(c, [[bikeX - 66 - i * 5, ly], [bikeX - 66 - i * 5 - len, ly]], 'rgba(255, 244, 214, 0.55)', 1.8);
    }
  }

  // Final offset bracket & reaction caption
  const isSpotOn = Math.abs(overshoot) < 0.03;
  if (stopped && !isSpotOn) {
    measureBracketH(
      c,
      stopX,
      endX,
      122,
      `${overshoot > 0 ? '+' : ''}${overshoot.toFixed(2)} m`,
      overshoot > 0 ? '#ffd0a8' : palette.creamWarm,
    );
  }
  const caption = isSpotOn
    ? 'Right on the chalk line.'
    : overshoot > 0
      ? 'Stop signs are now advance notices.'
      : 'Stopped with plenty to spare.';
  calloutPill(c, caption, 16, 14, stopped ? easeSmooth(afterStop * 3 + 0.4) : 0.35, isSpotOn ? 'good' : overshoot > 0 ? 'alert' : 'neutral');
}

function drawScale(c: CanvasRenderingContext2D, trial: Trial, earth: Trial, reveal: number) {
  const reading = trial.sample(0).x; // kg shown
  const forceN = trial.sample(0).y; // mg in N
  const earthN = earth.sample(0).y;
  const gRatio = forceN / earthN;
  const r = easeOutBack(reveal);
  const currentReading = reading * clamp01(r);
  const isTrueMass = Math.abs(reading - 64) < 0.3;

  // Floor & Sam on the bathroom scale
  const floorY = 248;
  contactShadow(c, 128, floorY + 2, 46, 5.5, 0.32);

  // Scale platform with spring compression proportional to force
  const compress = clamp01(gRatio * 0.5) * 4 * easeOutCubic(reveal);
  c.save();
  c.fillStyle = '#25423d';
  c.beginPath();
  c.roundRect(84, floorY - 14, 88, 15, 4);
  c.fill();
  c.fillStyle = palette.creamWarm;
  c.beginPath();
  c.roundRect(88, floorY - 18 + compress, 80, 7, 3);
  c.fill();
  c.restore();

  // Sam standing on the scale
  const mood: Mood = isTrueMass ? 'happy' : reading < 64 ? 'surprised' : 'strained';
  drawSam(c, 128, floorY - 17 + compress, {
    mood,
    crouch: gRatio > 1.15 ? 0.22 * easeOutCubic(reveal) : 0,
    scale: 1.05,
    showShadow: false,
  });

  // Downward weight force arrows flanking Sam (visibly shorter at low g, longer at high g!)
  const arrowLen = 16 + gRatio * 24;
  for (const ax of [74, 182]) {
    const topY = 175 - arrowLen * 0.4;
    const botY = topY + arrowLen;
    strokePath(c, [[ax, topY], [ax, botY]], palette.goldBright, 2.8);
    strokePath(c, [[ax - 5, botY - 6], [ax, botY], [ax + 5, botY - 6]], palette.goldBright, 2.8);
  }
  badge(c, `${forceN.toFixed(0)} N weight`, 128, floorY + 20);

  // Large cutaway analog dial on the right
  const cx = 324;
  const cy = 152;
  const rad = 84;
  contactShadow(c, cx, cy + rad + 6, 56, 5, 0.25);

  // Outer bezel & cream dial face
  c.save();
  c.fillStyle = palette.forest;
  c.beginPath();
  c.arc(cx, cy, rad + 7, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = palette.gold;
  c.lineWidth = 2.5;
  c.stroke();

  c.fillStyle = palette.cream;
  c.beginPath();
  c.arc(cx, cy, rad, 0, Math.PI * 2);
  c.fill();

  // Scale ticks & numeric labels (0 to 100 kg)
  const angleFor = (kg: number) => Math.PI * (0.78 + (1.44 * clamp01(kg / 100)));
  for (let kg = 0; kg <= 100; kg += 5) {
    const a = angleFor(kg);
    const major = kg % 20 === 0;
    const r0 = major ? rad - 16 : rad - 10;
    strokePath(
      c,
      [[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * (rad - 4), cy + Math.sin(a) * (rad - 4)]],
      major ? palette.ink : 'rgba(32, 54, 49, 0.45)',
      major ? 2.2 : 1.2,
    );
    if (major) {
      c.fillStyle = palette.ink;
      c.font = '700 10px system-ui, sans-serif';
      const lx = cx + Math.cos(a) * (rad - 27) - (kg === 100 ? 9 : kg === 0 ? 3 : 6);
      const ly = cy + Math.sin(a) * (rad - 27) + 3.5;
      c.fillText(String(kg), lx, ly);
    }
  }

  // Earth 64 kg reference dashed needle
  const aEarth = angleFor(64);
  strokePath(
    c,
    [[cx, cy], [cx + Math.cos(aEarth) * 60, cy + Math.sin(aEarth) * 60]],
    'rgba(32, 54, 49, 0.35)',
    2,
    [4, 4],
  );

  // Active coral needle
  const aNow = angleFor(currentReading);
  strokePath(c, [[cx, cy], [cx + Math.cos(aNow) * 64, cy + Math.sin(aNow) * 64]], palette.coralDeep, 4.5);
  c.fillStyle = palette.ink;
  c.beginPath();
  c.arc(cx, cy, 7, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = palette.gold;
  c.beginPath();
  c.arc(cx, cy, 3, 0, Math.PI * 2);
  c.fill();

  // Digital/odometer window inside dial
  c.fillStyle = palette.ink;
  c.beginPath();
  c.roundRect(cx - 32, cy + 32, 64, 22, 4);
  c.fill();
  c.fillStyle = palette.creamWarm;
  c.font = '700 12.5px system-ui, sans-serif';
  const txt = `${currentReading.toFixed(1)} kg`;
  c.fillText(txt, cx - c.measureText(txt).width / 2, cy + 47.5);
  c.restore();

  // Calibration badge
  badge(
    c,
    isTrueMass ? 'LOCAL CALIBRATION' : 'EARTH CALIBRATION',
    cx,
    cy + rad + 22,
    isTrueMass ? palette.forest : '#8c3318',
    palette.creamWarm,
  );

  const caption = isTrueMass
    ? 'Still 64 kg of Sam.'
    : reading < 64
      ? 'Flattering, but same Sam.'
      : 'Same Sam, heavier morning.';
  calloutPill(c, caption, 14, 14, easeSmooth(reveal * 1.6), isTrueMass ? 'good' : 'alert');
}

function drawSpring(c: CanvasRenderingContext2D, trial: Trial, earth: Trial, reveal: number) {
  const extCm = trial.sample(0).x;
  const stiffness = trial.sample(0).y;
  const earthExt = earth.sample(0).x;
  const beamY = 42;
  const floorY = 268;
  const restLen = 62;
  const pxPerCm = 3.1;
  const eased = easeOutBack(reveal);
  const hookY = beamY + restLen + extCm * pxPerCm * eased;
  const earthHookY = beamY + restLen + earthExt * pxPerCm;
  const bagBottom = hookY + 62;
  const clearance = Math.max(0, floorY - bagBottom);
  const lowClearance = clearance < 14;

  // Overhead beam & bracket
  c.fillStyle = palette.ink;
  c.fillRect(156, beamY - 10, 168, 12);
  c.fillStyle = palette.gold;
  c.beginPath();
  c.arc(240, beamY + 2, 5, 0, Math.PI * 2);
  c.fill();

  // Floor line & shadow
  strokePath(c, [[48, floorY], [432, floorY]], palette.ink, 3);
  contactShadow(c, 240, floorY + 2, 34 * (1 - clamp01(clearance / 140) * 0.45), 5, 0.3);

  // Earth equilibrium reference line
  strokePath(c, [[118, earthHookY + 62], [362, earthHookY + 62]], 'rgba(255, 247, 223, 0.65)', 1.8, [5, 5]);
  badge(c, 'Earth level', 112, earthHookY + 62, 'rgba(32, 54, 49, 0.8)', palette.creamWarm);

  // Helical coil spring — wire thickness visually encodes stiffness k!
  const coils = 12;
  const wireW = 1.8 + clamp01((stiffness - 60) / 160) * 3.4;
  const pts: Pair[] = [[240, beamY + 3]];
  for (let i = 1; i < coils * 2; i++) {
    const t = i / (coils * 2);
    const sx = 240 + (i % 2 === 1 ? 13 : -13);
    const sy = beamY + 6 + (hookY - beamY - 10) * t;
    pts.push([sx, sy]);
  }
  pts.push([240, hookY]);
  strokePath(c, pts, 'rgba(24, 53, 47, 0.45)', wireW + 2.2);
  strokePath(c, pts, palette.goldBright, wireW);

  // Grocery bag with produce peeking out
  c.save();
  // Handles
  strokePath(c, [[222, hookY + 14], [240, hookY], [258, hookY + 14]], '#7c4c2a', 3);
  // Baguette & greens & oranges peeking out
  c.fillStyle = '#e5a44b';
  c.beginPath();
  c.ellipse(222, hookY + 6, 7, 13, -0.3, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#5da363';
  c.beginPath();
  c.arc(254, hookY + 8, 10, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#eb8434';
  c.beginPath();
  c.arc(239, hookY + 11, 8, 0, Math.PI * 2);
  c.fill();
  // Kraft paper bag
  fillPath(
    c,
    `M210 ${hookY + 13} H270 L266 ${bagBottom} H214 Z`,
    '#cf9458',
  );
  fillPath(
    c,
    `M210 ${hookY + 13} H270 L268 ${hookY + 22} H212 Z`,
    '#e3b178',
  );
  strokePath(
    c,
    [[210, hookY + 13], [270, hookY + 13], [266, bagBottom], [214, bagBottom], [210, hookY + 13]],
    palette.ink,
    2,
  );
  // Bag label
  c.fillStyle = '#754624';
  c.font = '700 10px system-ui, sans-serif';
  c.fillText('3.0 kg', 226, hookY + 42);
  c.restore();

  // Extension dimension bracket on the right
  measureBracketV(
    c,
    316,
    beamY + restLen,
    hookY,
    `+${extCm.toFixed(1)} cm`,
    38,
    lowClearance ? '#ffb68a' : palette.goldBright,
  );
  // Stiffness pill near spring
  badge(c, `k = ${stiffness.toFixed(0)} N/m`, 156, (beamY + hookY) / 2);

  const isMatched = Math.abs(extCm - earthExt) < 0.3;
  const caption = isMatched
    ? 'Same clearance off the floor.'
    : lowClearance
      ? 'Groceries nearly touching the floor.'
      : extCm < earthExt
        ? 'Riding high on a light morning.'
        : 'Stretching toward the floor.';
  calloutPill(c, caption, 16, 14, easeSmooth(reveal * 1.6), isMatched ? 'good' : lowClearance ? 'alert' : 'neutral');
}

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

  // Takeoff board & sand pit strip
  c.fillStyle = palette.creamWarm;
  c.fillRect(58, 255, 22, 7);
  c.fillStyle = 'rgba(218, 186, 128, 0.85)';
  c.fillRect(82, 255, 366, 22);
  strokePath(c, [[52, 255], [452, 255]], palette.ink, 2.2);

  // Earth chalk target flag
  strokePath(c, [[earthMarkX, 150], [earthMarkX, 275]], palette.creamWarm, 2, [5, 4]);
  fillPath(c, `M${earthMarkX} 150 L${earthMarkX + 18} 156 L${earthMarkX} 162 Z`, palette.coral);
  badge(c, 'Earth mark', earthMarkX, 134, 'rgba(32, 54, 49, 0.82)', palette.creamWarm);

  // Earth reference arc (dashed)
  drawArc(c, earth, map, { color: 'rgba(255, 247, 223, 0.5)', width: 1.8, dash: [5, 5] });

  // Progressive active flight arc + equal-time stroboscopic dots
  drawArc(c, trial, map, { color: palette.goldBright, width: 2.6, upto: tClamped });
  for (let t = 0.1; t < tClamped; t += 0.1) {
    const m = trial.sample(t);
    const [mx, my] = map(m.x, m.y);
    c.fillStyle = palette.creamWarm;
    c.beginPath();
    c.arc(mx, my, 2.2, 0, Math.PI * 2);
    c.fill();
  }

  // Ground shadow tracking Sam horizontally
  const airFrac = clamp01(p.y / 0.6);
  contactShadow(c, sx, 260, 22 * (1 - airFrac * 0.45), 4.2, 0.3 * (1 - airFrac * 0.55));

  // Sand splash particles on touchdown!
  if (landed && afterLand < 0.75) {
    const sp = easeOutCubic(afterLand / 0.6);
    c.save();
    c.globalAlpha = clamp01(1 - afterLand / 0.75);
    c.fillStyle = '#e8c98e';
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * (0.12 + (i / 6) * 0.76);
      const d = 10 + sp * 28;
      const px = landX + Math.cos(a) * d;
      const py = 256 + Math.sin(a) * d + sp * sp * 14;
      c.beginPath();
      c.arc(px, py, 2.6, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  const diff = trial.measure - earth.measure;
  const isOnMark = Math.abs(diff) < 0.03;
  drawSam(c, sx, sy, {
    mood: landed ? (isOnMark ? 'happy' : 'surprised') : 'neutral',
    airborne: landed ? 0 : Math.sin(progress * Math.PI),
    crouch: landed ? Math.exp(-afterLand * 6) * 0.6 : 0,
    lean: landed ? 0.08 : 0.16 * (1 - progress),
    showShadow: false,
  });

  // Distance offset bracket at landing
  if (landed && !isOnMark) {
    measureBracketH(
      c,
      earthMarkX,
      landX,
      284,
      `${diff > 0 ? '+' : ''}${diff.toFixed(2)} m`,
      palette.goldBright,
    );
  }
  const caption = isOnMark
    ? 'Landed right on the chalk.'
    : diff > 0
      ? 'Way past the practice mark.'
      : 'Came up short in the sand.';
  calloutPill(c, caption, 16, 14, landed ? easeSmooth(afterLand * 3 + 0.4) : 0.35, isOnMark ? 'good' : 'alert');
}

function drawTap(c: CanvasRenderingContext2D, trial: Trial, earth: Trial, seconds: number) {
  const head = trial.sample(0).x;
  const earthHead = earth.sample(0).x;
  const fill = trial.sample(seconds).y; // 0..1
  const earthFill = clamp01(seconds / earth.duration);
  const outletY = 166;
  const pxPerMeter = 86;
  const waterSurfY = outletY - head * pxPerMeter;
  const earthSurfY = outletY - earthHead * pxPerMeter;
  const counterY = 254;
  const glassX = 266;
  const glassW = 48;
  const glassH = 54;
  const glassTop = counterY - glassH;
  const full = fill >= 0.999;
  const paceRatio = earth.duration / trial.duration; // >1 faster than Earth, <1 slower

  // Counter & wall shelf shadow
  strokePath(c, [[200, counterY], [456, counterY]], palette.ink, 3);

  // Earth head reference dashed line
  strokePath(c, [[52, earthSurfY], [186, earthSurfY]], 'rgba(255, 247, 223, 0.68)', 1.8, [5, 5]);

  // Elevated water tank (moves up/down with head!)
  const tankW = 94;
  const tankH = 44;
  const tankLeft = 72;
  const tankTop = waterSurfY - 14;
  c.save();
  // Support bracket
  strokePath(c, [[tankLeft + 10, tankTop + tankH], [tankLeft + 10, tankTop + tankH + 16]], palette.ink, 4);
  strokePath(c, [[tankLeft + tankW - 10, tankTop + tankH], [tankLeft + tankW - 10, tankTop + tankH + 16]], palette.ink, 4);
  // Tank shell
  c.fillStyle = '#25423d';
  c.beginPath();
  c.roundRect(tankLeft, tankTop, tankW, tankH, 5);
  c.fill();
  // Sight-glass water inside tank
  c.fillStyle = palette.water;
  c.fillRect(tankLeft + 6, waterSurfY, tankW - 12, tankTop + tankH - waterSurfY - 5);
  strokePath(c, [[tankLeft + 6, waterSurfY], [tankLeft + tankW - 6, waterSurfY]], palette.waterLight, 2);
  c.restore();
  badge(c, 'Earth 0.65 m', 214, earthSurfY, 'rgba(32, 54, 49, 0.84)', palette.creamWarm);

  // Head measurement bracket
  measureBracketV(c, 52, waterSurfY, outletY, `${head.toFixed(2)} m`, 32, palette.goldBright);

  // Copper feed pipe & brass tap
  strokePath(c, [[132, tankTop + tankH], [132, outletY - 12], [glassX, outletY - 12], [glassX, outletY]], '#c78a47', 9);
  strokePath(c, [[132, tankTop + tankH], [132, outletY - 12], [glassX, outletY - 12], [glassX, outletY]], '#e8bc7d', 2.5);
  // Tap handle
  strokePath(c, [[glassX - 10, outletY - 19], [glassX + 10, outletY - 19]], palette.coral, 4);

  // Flowing water stream (thickness & droplet speed respond to paceRatio!)
  const waterTopY = counterY - 3 - fill * (glassH - 6);
  if (!full) {
    const streamW = 2.6 + clamp01(paceRatio) * 2.8;
    strokePath(c, [[glassX, outletY + 2], [glassX, waterTopY]], palette.water, streamW);
    strokePath(c, [[glassX - 0.8, outletY + 2], [glassX - 0.8, waterTopY]], palette.waterLight, 1.2);
    // Animated flow pulses
    const dropSpeed = 75 * paceRatio;
    for (let i = 0; i < 4; i++) {
      const span = Math.max(8, waterTopY - outletY - 4);
      const dy = outletY + 3 + ((seconds * dropSpeed + (i * span) / 4) % span);
      c.fillStyle = palette.creamWarm;
      c.beginPath();
      c.arc(glassX, dy, 1.4, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Clear glass tumbler + water column + Earth-pace ghost level
  c.save();
  // Water fill
  const fillPx = fill * (glassH - 6);
  c.fillStyle = 'rgba(61, 153, 168, 0.88)';
  c.fillRect(glassX - glassW / 2 + 4, counterY - 3 - fillPx, glassW - 8, fillPx);
  if (fillPx > 2) {
    c.fillStyle = palette.waterLight;
    c.beginPath();
    c.ellipse(glassX, counterY - 3 - fillPx, glassW / 2 - 4, 3, 0, 0, Math.PI * 2);
    c.fill();
  }
  // Earth-pace ghost level line inside glass!
  if (Math.abs(paceRatio - 1) > 0.03 && !full) {
    const earthY = counterY - 3 - earthFill * (glassH - 6);
    strokePath(c, [[glassX - glassW / 2 + 2, earthY], [glassX + glassW / 2 - 2, earthY]], palette.goldBright, 2, [4, 3]);
  }
  // Glass outline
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

  // Maya waiting beside the tap — checking her watch when slow!
  const isMatched = Math.abs(paceRatio - 1) < 0.03;
  const mood: Mood = full ? 'happy' : paceRatio < 0.92 ? 'impatient' : 'happy';
  drawMaya(c, 374, 266, {
    mood,
    facing: -1,
    armMode: !full && paceRatio < 0.92 ? 'watch' : 'relaxed',
  });
  contactShadow(c, 374, 268, 22, 4.5);

  // Elapsed timer badge
  const elapsed = Math.min(seconds, trial.duration);
  badge(c, `${elapsed.toFixed(1)} s / ${trial.duration.toFixed(1)} s`, glassX, counterY + 18);

  const caption = isMatched
    ? 'Earth fill time restored.'
    : paceRatio < 1
      ? 'Slowest glass of water all week.'
      : 'Full before you blink.';
  calloutPill(c, caption, 212, 14, 1, isMatched ? 'good' : paceRatio < 1 ? 'alert' : 'neutral');
}

function drawDoor(c: CanvasRenderingContext2D, trial: Trial, earth: Trial, reveal: number) {
  const netTorque = trial.sample(0).x; // positive = closes, negative = spring opens
  const massKg = trial.sample(0).y;
  const closes = netTorque >= -0.0001;
  const eased = easeOutCubic(reveal);

  // Door swings from half-open (0.55) to shut (0.0) if closes, or wide open (1.0) if spring wins
  const targetOpen = Math.abs(netTorque) < 0.0001 ? 0.55 : closes ? 0 : 1;
  const openFrac = 0.55 + (targetOpen - 0.55) * eased;
  const angle = openFrac * 1.25;

  // Wall cabinet body
  const cabX = 96;
  const cabY = 66;
  const cabW = 152;
  const cabH = 142;
  contactShadow(c, cabX + cabW / 2, cabY + cabH + 12, 76, 5, 0.22);

  c.save();
  // Outer cabinet box
  c.fillStyle = '#25423d';
  c.fillRect(cabX, cabY, cabW, cabH);
  // Warm interior recess
  c.fillStyle = '#6e5644';
  c.fillRect(cabX + 10, cabY + 10, cabW - 20, cabH - 20);
  // Interior shelf & jars
  c.fillStyle = '#dec3a0';
  c.fillRect(cabX + 10, cabY + 66, cabW - 20, 5);
  // Bowl & jar inside
  c.fillStyle = palette.gold;
  c.beginPath();
  c.arc(cabX + 54, cabY + 57, 10, 0, Math.PI, false);
  c.fill();
  c.fillStyle = palette.creamWarm;
  c.beginPath();
  c.roundRect(cabX + 90, cabY + 34, 18, 32, 4);
  c.fill();
  c.fillStyle = palette.aqua;
  c.beginPath();
  c.roundRect(cabX + 46, cabY + 88, 22, 30, 5);
  c.fill();
  c.restore();

  // Opening spring on the left side (visibly stretches/contracts with door!)
  const edgeX = cabX + 8 + (cabW - 16) * Math.cos(angle);
  const springEndX = cabX + 12 + (edgeX - cabX - 12) * 0.45;
  const springPts: Pair[] = [[cabX + 8, cabY + 114]];
  for (let i = 1; i < 8; i++) {
    springPts.push([
      cabX + 8 + ((springEndX - cabX - 8) * i) / 8,
      cabY + 114 + (i % 2 ? -5 : 5),
    ]);
  }
  springPts.push([springEndX, cabY + 114]);
  strokePath(c, springPts, '#f09c67', 2.4);

  // Swinging wooden cabinet door (foreshortened cleanly)
  const doorW = Math.max(10, edgeX - (cabX + 8));
  c.save();
  c.fillStyle = '#b98258';
  c.fillRect(cabX + 8, cabY + 6, doorW, cabH - 12);
  // Inner panel bevel
  if (doorW > 26) {
    c.strokeStyle = '#925e39';
    c.lineWidth = 2;
    c.strokeRect(cabX + 16, cabY + 16, doorW - 16, cabH - 32);
  }
  c.strokeStyle = palette.creamWarm;
  c.lineWidth = 2;
  c.strokeRect(cabX + 8, cabY + 6, doorW, cabH - 12);
  // Brass knob
  c.fillStyle = palette.goldBright;
  c.beginPath();
  c.arc(edgeX - 7, cabY + cabH / 2, 4, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Latch click flash when closed!
  if (closes && openFrac < 0.04) {
    c.save();
    c.strokeStyle = palette.goldBright;
    c.lineWidth = 2.2;
    for (let i = -1; i <= 1; i++) {
      const a = i * 0.45;
      strokePath(
        c,
        [[cabX + cabW + 4, cabY + cabH / 2 + i * 6], [cabX + cabW + 14, cabY + cabH / 2 + i * 10 + Math.sin(a) * 2]],
        palette.goldBright,
        2,
      );
    }
    c.restore();
  }

  // Pulley wheel & cord & cast-iron counterweight
  const pulleyX = 318;
  const pulleyY = 86;
  const weightY = 152 + (1 - openFrac) * 44; // drops down as door closes, pulled up as door opens!
  strokePath(c, [[edgeX, pulleyY], [pulleyX, pulleyY], [pulleyX, weightY]], palette.goldBright, 2.8);
  // Pulley wheel
  c.save();
  c.fillStyle = palette.ink;
  c.beginPath();
  c.arc(pulleyX, pulleyY, 10, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = palette.gold;
  c.lineWidth = 2;
  c.stroke();
  const spokeA = openFrac * 4;
  strokePath(
    c,
    [
      [pulleyX - Math.cos(spokeA) * 7, pulleyY - Math.sin(spokeA) * 7],
      [pulleyX + Math.cos(spokeA) * 7, pulleyY + Math.sin(spokeA) * 7],
    ],
    palette.creamWarm,
    1.5,
  );
  c.restore();

  // Counterweight block scaled with mass!
  const wSize = 26 * Math.sqrt(massKg / 1.2);
  c.save();
  c.fillStyle = '#203631';
  c.beginPath();
  c.roundRect(pulleyX - wSize / 2, weightY, wSize, wSize, 4);
  c.fill();
  c.strokeStyle = palette.goldBright;
  c.lineWidth = 1.6;
  c.stroke();
  c.fillStyle = palette.creamWarm;
  c.font = '700 9.5px system-ui, sans-serif';
  const mLabel = `${massKg.toFixed(1)}kg`;
  c.fillText(mLabel, pulleyX - c.measureText(mLabel).width / 2, weightY + wSize / 2 + 3.5);
  c.restore();

  // Torque tug-of-war readout bar at bottom
  const closeTorque = netTorque + 0.85;
  badge(c, `Spring opens: 0.85 N·m`, 116, 250, 'rgba(140, 51, 24, 0.88)', palette.creamWarm);
  badge(c, `Weight closes: ${closeTorque.toFixed(2)} N·m`, 316, 250, 'rgba(36, 76, 64, 0.92)', palette.creamWarm);

  const isEarthMargin = Math.abs(netTorque - earth.measure) < 0.02;
  const caption = !closes
    ? 'The spring won — door stays open.'
    : isEarthMargin
      ? 'Closes with its usual margin.'
      : 'Slams shut with extra torque.';
  calloutPill(c, caption, 16, 14, easeSmooth(reveal * 1.6), !closes ? 'alert' : isEarthMargin ? 'good' : 'neutral');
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
  switch (scene.id) {
    case 'shot':
      paintBasketball(c, trial, seconds, earth);
      break;
    case 'coffee':
      drawCoffee(c, trial, earth, seconds, reveal);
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
}

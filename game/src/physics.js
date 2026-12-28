// Stone physics: ice drag, the curl a turn puts on a stone, sweeping
// that carries it farther and straighter, and granite-on-granite hits.

import { SHEET, PHYSICS } from './config.js';

export function makeStone(team, x, y) {
  return {
    team, x, y, vx: 0, vy: 0, turn: 1, spin: 0,
    moving: false, inPlay: true, touched: false, thrown: false,
    trail: [],
  };
}

export function stoneSpeed(s) { return Math.hypot(s.vx, s.vy); }

// Advance every moving stone by dt. `sweep` is 0..1 for the thrown stone.
// Returns collision events [{a, b, strength}] for sound and callouts.
export function stepStones(stones, thrown, sweep, dt) {
  const hits = [];
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  for (let k = 0; k < sub; k++) {
    for (const s of stones) {
      if (!s.inPlay || !s.moving) continue;
      const speed = stoneSpeed(s);
      if (speed <= 0) { s.moving = false; continue; }
      const swept = s === thrown ? sweep : 0;
      const drag = PHYSICS.friction * (1 - swept * (1 - PHYSICS.sweepFriction));
      // Curl bites harder as the stone slows — that late break is the game.
      const curl = PHYSICS.curlBase * s.turn
        * (0.35 + 0.95 * Math.max(0, 1 - speed / 620))
        * (1 - swept * (1 - PHYSICS.sweepCurl));
      const px = -s.vy / speed, py = s.vx / speed;   // left of travel
      s.vx += px * curl * h;
      s.vy += py * curl * h;
      const after = Math.max(0, speed - drag * h);
      const scale = after / Math.max(1e-6, stoneSpeed(s));
      s.vx *= scale; s.vy *= scale;
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.spin += s.turn * h * (0.6 + speed / 300);
      if (after < PHYSICS.stopSpeed) { s.vx = 0; s.vy = 0; s.moving = false; }
    }
    collide(stones, hits);
  }
  return hits;
}

function collide(stones, hits) {
  const minDist = SHEET.stoneR * 2;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.inPlay) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.inPlay) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist, ny = dy / dist;
      const push = (minDist - dist) / 2 + 0.01;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      // Equal masses: swap the normal components, keep the tangent —
      // that is what makes a thin hit roll the shooter sideways.
      const impulse = rel * (1 + PHYSICS.restitution) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = stoneSpeed(a) >= PHYSICS.stopSpeed;
      b.moving = stoneSpeed(b) >= PHYSICS.stopSpeed;
      a.touched = true; b.touched = true;
      hits.push({ a, b, strength: rel });
    }
  }
}

// Stones that leave the sheet, or a delivery that never crosses the far
// hog line, come off. Returns the stones removed this step.
export function cullStones(stones, thrown) {
  const removed = [];
  for (const s of stones) {
    if (!s.inPlay) continue;
    const outSide = s.y < SHEET.top + 4 || s.y > SHEET.bottom - 4;
    const outBack = s.x - SHEET.stoneR > SHEET.backLineX;
    const outFront = s.x < SHEET.left - 30;
    if (outSide || outBack || outFront) {
      s.inPlay = false; s.moving = false; removed.push(s);
    }
  }
  if (thrown && thrown.inPlay && !thrown.moving && !thrown.touched
      && thrown.x + SHEET.stoneR < SHEET.farHogX) {
    thrown.inPlay = false; removed.push(thrown);   // hogged: never made the line
  }
  return removed;
}

export function anyMoving(stones) {
  return stones.some((s) => s.inPlay && s.moving);
}

// Where a delivery would finish on clean ice — the dotted line a player
// aims with. Same drag and curl as the real step, no collisions.
export function predictPath(angle, speed, turn) {
  const pts = [];
  let x = SHEET.hackX, y = SHEET.centreY;
  let vx = Math.cos(angle) * speed, vy = Math.sin(angle) * speed;
  const h = 1 / 120;
  for (let i = 0; i < 120 * 7; i++) {
    const sp = Math.hypot(vx, vy);
    if (sp < PHYSICS.stopSpeed) break;
    const curl = PHYSICS.curlBase * turn * (0.35 + 0.95 * Math.max(0, 1 - sp / 620));
    vx += (-vy / sp) * curl * h;
    vy += (vx / sp) * curl * h;
    const after = Math.max(0, sp - PHYSICS.friction * h);
    const scale = after / Math.max(1e-6, Math.hypot(vx, vy));
    vx *= scale; vy *= scale;
    x += vx * h; y += vy * h;
    if (i % 9 === 0) pts.push({ x, y });
    if (x > SHEET.right + 20 || y < SHEET.top || y > SHEET.bottom) break;
  }
  pts.push({ x, y });
  return pts;
}

// Curl drift over a full draw, so the AI can aim off to allow for it.
export function curlDrift(speed, turn) {
  const pts = predictPath(0, speed, turn);
  const end = pts[pts.length - 1];
  return { dx: end.x - SHEET.hackX, dy: end.y - SHEET.centreY };
}

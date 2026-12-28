// The Glacier skip: reads the house like a curler, not a calculator.
// Draw to the button when it is open, take out the shot stone when it is
// not, guard a lead late, and always allow for the curl.

import { SHEET, drawSpeed } from './config.js';
import { curlDrift } from './physics.js';

export function distToButton(s) {
  return Math.hypot(s.x - SHEET.teeX, s.y - SHEET.centreY);
}

export function inHouse(s) {
  return s.inPlay && distToButton(s) <= SHEET.houseOuter + SHEET.stoneR;
}

// stones: all in play. team: the AI team index. ctx: {stonesLeft, hammer,
// scoreDiff, end, ends}. Returns {angle, speed, turn, call}.
export function chooseShot(stones, team, ctx, rng, skill) {
  const mine = stones.filter((s) => s.inPlay && s.team === team);
  const theirs = stones.filter((s) => s.inPlay && s.team !== team);
  const theirInHouse = theirs.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  const myInHouse = mine.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  const iAmShot = myInHouse.length > 0
    && (theirInHouse.length === 0 || distToButton(myInHouse[0]) < distToButton(theirInHouse[0]));

  let target, speed, call;
  if (theirInHouse.length > 0 && !iAmShot) {
    // Takeout: strike the shot stone full enough to clear it, with the
    // weight to roll the shooter somewhere useful afterwards.
    const victim = theirInHouse[0];
    const crowded = theirInHouse.length >= 2 && ctx.stonesLeft <= 2;
    target = { x: victim.x, y: victim.y };
    speed = drawSpeed(victim.x - SHEET.hackX) + (crowded ? 150 : 118);
    call = crowded ? 'DOUBLE TRY' : 'TAKEOUT';
  } else if (iAmShot && ctx.stonesLeft <= 3 && ctx.scoreDiff >= 0) {
    // Sitting shot with stones to come: guard the front of the house.
    target = { x: SHEET.farHogX + 78, y: SHEET.centreY + (myInHouse[0].y - SHEET.centreY) * 0.55 };
    speed = drawSpeed(target.x - SHEET.hackX) + 6;
    call = 'GUARD';
  } else if (theirInHouse.length > 0 && iAmShot && ctx.stonesLeft === 1 && ctx.hammer) {
    // Last stone, already shot: draw another one in for the extra point.
    target = { x: SHEET.teeX - 26, y: SHEET.centreY + (myInHouse[0].y > SHEET.centreY ? -34 : 34) };
    speed = drawSpeed(target.x - SHEET.hackX) + 4;
    call = 'DRAW FOR TWO';
  } else {
    // Open house: draw to the button, or freeze onto their stone if it
    // is already buried and a takeout would wreck our own position.
    const buried = theirInHouse[0] && distToButton(theirInHouse[0]) < 40 && myInHouse.length > 0;
    if (buried) {
      target = { x: theirInHouse[0].x - SHEET.stoneR * 2 - 2, y: theirInHouse[0].y };
      call = 'FREEZE';
    } else {
      target = { x: SHEET.teeX + rng.range(-14, 20), y: SHEET.centreY + rng.range(-26, 26) };
      call = 'DRAW';
    }
    speed = drawSpeed(target.x - SHEET.hackX) + 5;
  }

  // Pick the turn that curls away from trouble, then aim off for drift.
  const turn = target.y >= SHEET.centreY ? -1 : 1;
  const drift = curlDrift(speed, turn);
  const aimX = target.x;
  const aimY = target.y - drift.dy * (target.x - SHEET.hackX) / Math.max(1, drift.dx);
  let angle = Math.atan2(aimY - SHEET.centreY, aimX - SHEET.hackX);
  angle += rng.gauss() * skill.aimError;
  speed += rng.gauss() * skill.weightError;
  return { angle, speed: Math.max(280, Math.min(650, speed)), turn, call, target };
}

// Should the AI brooms come out? Sweep a draw that is dying short of the
// house; leave a takeout alone once it is on line.
export function aiWantsSweep(stone, call) {
  if (!stone || !stone.moving) return 0;
  const speed = Math.hypot(stone.vx, stone.vy);
  const reach = stone.x + (speed * speed) / (2 * 104);
  if (call.includes('TAKEOUT') || call.includes('DOUBLE')) return 0;
  if (reach < SHEET.teeX - 60 && stone.x > SHEET.nearHogX) return 0.85;
  return 0;
}

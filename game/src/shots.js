// Posed scenes for the entry screenshots (?shot=cover|aim|takeout|score).
// Each is a real match state rendered by the game's own drawing code:
// sheet from above, house, both teams' stones, a brush trail, and the
// end, hammer and score on screen.

import { SHEET } from './config.js';
import { makeStone } from './physics.js';

function place(match, team, x, y, spin = 0.4) {
  const s = makeStone(team, x, y);
  s.spin = spin;
  s.touched = true;
  match.stones.push(s);
  return s;
}

function layBrushTrail(match, x0, y0, x1, y1, bend) {
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * bend;
    match.brushTrail.push({
      x, y,
      angle: Math.atan2(y1 - y0, x1 - x0),
      strength: 0.75 + 0.25 * Math.sin(t * 9),
      born: match.time - (1 - t) * 1.6,
    });
  }
}

function base(match, end, scores, endScores, hammer, thrown) {
  match.phase = 'sliding';
  match.end = end;
  match.scores = scores;
  match.endScores = endScores;
  match.hammer = hammer;
  match.thrownCount = thrown;
  match.time = 12;
  match.stones = [];
  match.brushTrail = [];
  match.particles = [];
  match.callout = '';
}

export function poseShot(match, name) {
  if (name === 'cover') {
    base(match, 3, [3, 2], [[2, 0], [1, 2]], 0, [4, 4]);
    place(match, 1, SHEET.teeX + 14, SHEET.centreY - 6, 0.9);    // glacier sitting shot
    place(match, 0, SHEET.teeX - 52, SHEET.centreY - 44, 0.2);
    place(match, 0, SHEET.teeX + 38, SHEET.centreY + 52, 1.4);
    place(match, 1, SHEET.teeX - 78, SHEET.centreY + 66, 2.1);
    place(match, 0, 638, SHEET.centreY - 56, 0.7);               // your guard
    place(match, 1, 652, SHEET.centreY + 62, 1.8);
    const thrown = place(match, 0, 548, SHEET.centreY + 26, 0.5);
    thrown.vx = 330; thrown.vy = -38; thrown.moving = true; thrown.thrown = true;
    match.thrown = thrown;
    match.turnTeam = 0;
    match.sweep = 0.95;
    match.shotCall = 'DRAW WEIGHT';
    match.commentary = 'Sweep! Carry it past the guard and curl it onto the button.';
    layBrushTrail(match, 300, SHEET.centreY + 54, 592, SHEET.centreY + 18, -16);
    match.say('SWEEP!', 99);
    match.callout = '';
    return { mouseX: 640, mouseY: 430 };
  }
  if (name === 'aim') {
    base(match, 2, [2, 1], [[2, 1]], 1, [3, 3]);
    match.phase = 'aim';
    match.turnTeam = 0;
    match.weight = 0.40;
    match.turn = -1;
    match.aimAngle = 0.078;   // aimed wide; the turn curls it back to the button
    place(match, 1, SHEET.teeX + 8, SHEET.centreY + 18, 1.1);
    place(match, 0, SHEET.teeX - 64, SHEET.centreY + 30, 0.3);
    place(match, 1, SHEET.teeX + 70, SHEET.centreY - 58, 2.4);
    place(match, 0, 676, SHEET.centreY - 84, 0.8);
    place(match, 1, 700, SHEET.centreY + 96, 1.6);
    match.commentary = 'Your stone: aim the curl around the guard, draw to the button.';
    layBrushTrail(match, 330, SHEET.centreY - 40, 640, SHEET.centreY - 78, 12);
    return { mouseX: 806, mouseY: 452 };
  }
  if (name === 'takeout') {
    base(match, 4, [5, 5], [[2, 0], [0, 3], [3, 2]], 0, [5, 6]);
    place(match, 1, SHEET.teeX - 4, SHEET.centreY - 8, 0.6);     // the victim
    place(match, 1, SHEET.teeX + 56, SHEET.centreY + 44, 1.9);
    place(match, 0, SHEET.teeX - 88, SHEET.centreY + 58, 0.1);
    place(match, 0, SHEET.teeX + 24, SHEET.centreY - 92, 2.8);
    place(match, 1, 690, SHEET.centreY - 40, 1.2);
    const thrown = place(match, 0, 742, SHEET.centreY - 14, 0.4);
    thrown.vx = 520; thrown.vy = 6; thrown.moving = true; thrown.thrown = true;
    match.thrown = thrown;
    match.turnTeam = 0;
    match.sweep = 0;
    match.shotCall = 'TAKEOUT WEIGHT';
    match.commentary = 'Takeout weight — clear their shot stone and stay for two!';
    layBrushTrail(match, 320, SHEET.centreY + 8, 700, SHEET.centreY - 16, 8);
    match.spray(776, SHEET.centreY - 10, 14);
    match.say('TAKEOUT!', 99);
    return { mouseX: 812, mouseY: 400 };
  }
  if (name === 'score') {
    base(match, 3, [5, 3], [[2, 0], [1, 2], [2, 1]], 1, [6, 6]);
    match.phase = 'endDone';
    place(match, 0, SHEET.teeX + 10, SHEET.centreY - 12, 0.5);
    place(match, 0, SHEET.teeX - 44, SHEET.centreY + 34, 1.7);
    place(match, 1, SHEET.teeX + 72, SHEET.centreY + 30, 2.2);
    place(match, 1, SHEET.teeX - 96, SHEET.centreY - 52, 0.9);
    place(match, 0, 684, SHEET.centreY + 70, 1.3);
    match.lastEndResult = match.scoreEnd();
    match.commentary = 'End 3: you score 2. Glacier take the hammer into the last end.';
    layBrushTrail(match, 340, SHEET.centreY + 30, 760, SHEET.centreY - 6, -10);
    return { mouseX: 812, mouseY: 408 };
  }
  return null;
}

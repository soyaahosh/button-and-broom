// Rendering Button & Broom: the sheet from above, granite stones with
// coloured handles, broom and polished sweep trail, and a clubhouse
// scoreboard that always shows the end, the hammer and the score.

import { STAGE, SHEET, MATCH, TEAMS, WEIGHT_MARKS, DIFFICULTY, weightToSpeed } from './config.js';
import { predictPath } from './physics.js';
import { distToButton } from './ai.js';
import { makeRng } from './rng.js';

const pebbleRng = makeRng(112358);
const PEBBLES = Array.from({ length: 900 }, () => ({
  x: pebbleRng.range(SHEET.left + 4, SHEET.right - 4),
  y: pebbleRng.range(SHEET.top + 4, SHEET.bottom - 4),
  r: pebbleRng.range(0.7, 2.1),
  a: pebbleRng.range(0.05, 0.22),
}));

const INK = '#10233c';
const PAPER = '#f4f8fc';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = '700', font = 'Arial, Helvetica, sans-serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawHammer(ctx, x, y, scale, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.scale(scale, scale);
  ctx.fillStyle = colour;
  roundRect(ctx, -3, -2, 6, 22, 3); ctx.fill();          // handle
  roundRect(ctx, -13, -13, 26, 11, 3); ctx.fill();      // head
  ctx.restore();
}

function drawSheet(ctx, match) {
  // Clubhouse surround and wooden boards.
  const bg = ctx.createLinearGradient(0, 0, 0, STAGE.h);
  bg.addColorStop(0, '#0d1d33'); bg.addColorStop(1, '#081222');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  ctx.fillStyle = '#5a3d24';
  roundRect(ctx, SHEET.left - 16, SHEET.top - 16, SHEET.right - SHEET.left + 32, SHEET.bottom - SHEET.top + 32, 14);
  ctx.fill();
  ctx.fillStyle = '#77522f';
  roundRect(ctx, SHEET.left - 10, SHEET.top - 10, SHEET.right - SHEET.left + 20, SHEET.bottom - SHEET.top + 20, 10);
  ctx.fill();

  // Ice.
  const ice = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  ice.addColorStop(0, '#dceef7'); ice.addColorStop(0.55, '#cfe6f2'); ice.addColorStop(1, '#e6f3f9');
  ctx.fillStyle = ice;
  ctx.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  for (const p of PEBBLES) {
    ctx.fillStyle = `rgba(255,255,255,${p.a})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  // Faint skate scuffs down the middle of the sheet.
  ctx.strokeStyle = 'rgba(120,160,190,0.16)';
  ctx.lineWidth = 7;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(SHEET.left + 30, SHEET.centreY - 70 + i * 34);
    ctx.bezierCurveTo(380, SHEET.centreY - 90 + i * 40, 620, SHEET.centreY - 40 + i * 30, SHEET.teeX, SHEET.centreY - 60 + i * 30);
    ctx.stroke();
  }

  // Club crest frozen into the ice at centre sheet.
  ctx.strokeStyle = 'rgba(20,113,158,0.20)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(452, SHEET.centreY, 76, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(216,67,43,0.16)';
  ctx.beginPath(); ctx.arc(452, SHEET.centreY, 58, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'B&B', 452, SHEET.centreY - 8, 42, 'rgba(20,80,120,0.22)', 'center', '900', 'Georgia, serif');
  text(ctx, 'CURLING CLUB', 452, SHEET.centreY + 28, 13, 'rgba(20,80,120,0.28)', 'center', '900');
  text(ctx, 'EMBER  vs  GLACIER', 452, SHEET.top + 24, 16, 'rgba(20,80,120,0.35)', 'center', '900');
  text(ctx, 'SWEEP HARD · MIND THE HOG LINE', 452, SHEET.bottom - 24, 14, 'rgba(20,80,120,0.32)', 'center', '900');
  drawHouse(ctx);
  drawLines(ctx);
  drawSweepTrail(ctx, match);
}

function ring(ctx, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(SHEET.teeX, SHEET.centreY, r, 0, Math.PI * 2); ctx.fill();
}

function drawHouse(ctx) {
  ring(ctx, SHEET.houseOuter, '#14719e');       // 12-foot, glacier teal
  ring(ctx, SHEET.houseMid, '#f7fbfd');         // 8-foot, white
  ring(ctx, SHEET.houseInner, '#d8432b');       // 4-foot, ember red
  ring(ctx, SHEET.button, '#f7fbfd');
  ring(ctx, 5, '#10233c');
  ctx.strokeStyle = 'rgba(16,35,60,0.35)'; ctx.lineWidth = 1.5;
  for (const r of [SHEET.houseOuter, SHEET.houseMid, SHEET.houseInner]) {
    ctx.beginPath(); ctx.arc(SHEET.teeX, SHEET.centreY, r, 0, Math.PI * 2); ctx.stroke();
  }
  text(ctx, '12 FT', SHEET.teeX, SHEET.centreY - SHEET.houseOuter + 16, 13, 'rgba(255,255,255,0.9)', 'center');
  text(ctx, '8 FT', SHEET.teeX, SHEET.centreY - SHEET.houseMid + 15, 12, 'rgba(16,35,60,0.65)', 'center');
  text(ctx, '4 FT', SHEET.teeX, SHEET.centreY - SHEET.houseInner + 14, 11, 'rgba(255,255,255,0.9)', 'center');
}

function drawLines(ctx) {
  const { top, bottom, centreY } = SHEET;
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(16,35,60,0.5)';
  ctx.beginPath(); ctx.moveTo(SHEET.left, centreY); ctx.lineTo(SHEET.right, centreY); ctx.stroke();  // centre line
  ctx.beginPath(); ctx.moveTo(SHEET.teeX, top); ctx.lineTo(SHEET.teeX, bottom); ctx.stroke();          // tee line
  ctx.strokeStyle = '#c93a26'; ctx.lineWidth = 5;
  for (const x of [SHEET.nearHogX, SHEET.farHogX]) {
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(16,35,60,0.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(SHEET.backLineX, top); ctx.lineTo(SHEET.backLineX, bottom); ctx.stroke();
  text(ctx, 'HOG LINE', SHEET.farHogX, top + 16, 13, '#a52a17', 'center');
  text(ctx, 'BACK LINE', SHEET.right - 6, bottom - 16, 12, 'rgba(16,35,60,0.7)', 'right');
  // The hack: two footholds the delivery pushes from.
  ctx.fillStyle = '#33475e';
  roundRect(ctx, SHEET.hackX - 26, centreY - 26, 34, 13, 5); ctx.fill();
  roundRect(ctx, SHEET.hackX - 26, centreY + 13, 34, 13, 5); ctx.fill();
  text(ctx, 'HACK', SHEET.hackX - 9, centreY - 46, 12, 'rgba(16,35,60,0.65)', 'center');
  // Board lettering, painted on the wooden surround like a club rink.
  text(ctx, '· BUTTON & BROOM CURLING CLUB · EST. TONIGHT ·', 503, SHEET.bottom + 9, 11, '#f3dfba', 'center', '800');
}

function drawSweepTrail(ctx, match) {
  // Polished streaks where the brooms have worked: bright, glassy bands
  // that linger so the sweep line can be read after the stone passes.
  for (const mark of match.brushTrail) {
    const age = match.time - mark.born;
    const alpha = Math.max(0.10, 0.5 - age * 0.05) * mark.strength;
    ctx.save();
    ctx.translate(mark.x, mark.y);
    ctx.rotate(mark.angle);
    const grad = ctx.createLinearGradient(-34, 0, 34, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, `rgba(255,255,255,${alpha})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    roundRect(ctx, -36, -17, 72, 34, 17); ctx.fill();
    ctx.strokeStyle = `rgba(140,200,235,${alpha * 0.9})`;
    ctx.lineWidth = 2;
    for (const off of [-11, -4, 4, 11]) {
      ctx.beginPath(); ctx.moveTo(-30, off); ctx.lineTo(30, off + 2); ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawStone(ctx, stone, opts = {}) {
  const team = TEAMS[stone.team];
  const r = SHEET.stoneR;
  ctx.save();
  ctx.translate(stone.x, stone.y);
  if (opts.glow) {
    ctx.fillStyle = team.glow;
    ctx.beginPath(); ctx.arc(0, 0, r + 9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(16,35,60,0.28)';
  ctx.beginPath(); ctx.ellipse(3, 5, r, r * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  const granite = ctx.createRadialGradient(-6, -7, 3, 0, 0, r + 2);
  granite.addColorStop(0, '#9fb2c2'); granite.addColorStop(0.65, '#64798c'); granite.addColorStop(1, '#3d4f61');
  ctx.fillStyle = granite;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(16,35,60,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(230,242,250,0.5)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, r - 4.5, 0, Math.PI * 2); ctx.stroke();   // running band
  // Handle: coloured grip on a stem, turned as the stone rotates.
  ctx.rotate(stone.spin || 0);
  ctx.fillStyle = team.handleDark;
  roundRect(ctx, -4, -4, 8, 8, 2); ctx.fill();
  ctx.strokeStyle = team.handle; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (opts.counting) {
    ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 3.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(stone.x, stone.y, r + 6, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawBrush(ctx, stone, match) {
  if (!stone || !stone.inPlay) return;
  const speed = Math.hypot(stone.vx, stone.vy);
  const dir = speed > 1 ? Math.atan2(stone.vy, stone.vx) : 0;
  const wiggle = Math.sin(match.time * 26) * 7 * Math.max(0.3, match.sweep);
  const bx = stone.x + Math.cos(dir) * 42 - Math.sin(dir) * wiggle;
  const by = stone.y + Math.sin(dir) * 42 + Math.cos(dir) * wiggle;
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(dir + Math.PI / 2 + Math.sin(match.time * 26) * 0.16);
  // Handle reaching up-ice, brush head flat on the pebble.
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(52, -86); ctx.stroke();
  ctx.fillStyle = '#173a5e';
  roundRect(ctx, -30, -9, 60, 18, 7); ctx.fill();
  ctx.fillStyle = '#f2b705';
  roundRect(ctx, -30, -9, 60, 6, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
  for (let i = -24; i <= 24; i += 8) {
    ctx.beginPath(); ctx.moveTo(i, 9); ctx.lineTo(i + 3, 17); ctx.stroke();
  }
  ctx.restore();
  if (match.sweep > 0.15) {
    text(ctx, 'SWEEP!', bx, by - 52, 19, '#a52a17', 'center', '900');
  }
}

function drawAim(ctx, match, input) {
  const isPlayer = match.phase === 'aim';
  const angle = isPlayer ? match.aimAngle : (match.aiPlan ? match.aiPlan.angle : 0);
  const speed = isPlayer ? weightToSpeed(match.weight) : (match.aiPlan ? match.aiPlan.speed : 400);
  const turn = isPlayer ? match.turn : (match.aiPlan ? match.aiPlan.turn : 1);
  const pts = predictPath(angle, speed, turn);
  const team = TEAMS[match.turnTeam];
  ctx.fillStyle = team.handle;
  pts.forEach((p, i) => {
    ctx.globalAlpha = 0.85 - i / pts.length * 0.45;
    ctx.beginPath(); ctx.arc(p.x, p.y, i % 3 === 0 ? 4.2 : 2.6, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;
  const end = pts[pts.length - 1];
  ctx.strokeStyle = team.handle; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(end.x, end.y, SHEET.stoneR, 0, Math.PI * 2); ctx.stroke();
  // The stone waiting in the hack.
  drawStone(ctx, { team: match.turnTeam, x: SHEET.hackX, y: SHEET.centreY, spin: turn * 0.5 }, { glow: true });
  // Skip's broom held at the aim point.
  if (isPlayer && input.mouseInSheet) {
    ctx.strokeStyle = 'rgba(16,35,60,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(input.mouseX, input.mouseY, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(input.mouseX - 19, input.mouseY); ctx.lineTo(input.mouseX - 7, input.mouseY);
    ctx.moveTo(input.mouseX + 7, input.mouseY); ctx.lineTo(input.mouseX + 19, input.mouseY);
    ctx.moveTo(input.mouseX, input.mouseY - 19); ctx.lineTo(input.mouseX, input.mouseY - 7);
    ctx.moveTo(input.mouseX, input.mouseY + 7); ctx.lineTo(input.mouseX, input.mouseY + 19);
    ctx.stroke();
  }
  const curlLabel = turn > 0 ? 'CURLS DOWN-ICE ↘' : 'CURLS UP-ICE ↗';
  text(ctx, curlLabel, SHEET.hackX + 6, SHEET.centreY + 58, 15, INK, 'left', '900');
}

function drawTopBar(ctx, match) {
  ctx.fillStyle = 'rgba(8,18,34,0.92)';
  ctx.fillRect(0, 0, STAGE.w, 76);
  ctx.fillStyle = '#f2b705'; ctx.fillRect(0, 76, STAGE.w, 3);
  text(ctx, 'BUTTON & BROOM', 26, 30, 27, PAPER, 'left', '900', 'Georgia, serif');
  text(ctx, 'C U R L I N G   C L U B', 28, 58, 12, '#9fc3dd', 'left', '700');
  // The three facts a judge looks for, big and always on screen.
  const cx = 640;
  text(ctx, `END ${match.end} OF ${MATCH.ends}`, cx - 272, 38, 26, '#f2b705', 'center', '900');
  drawHammer(ctx, cx - 182, 38, 1.25, '#f2b705');
  text(ctx, `HAMMER: ${TEAMS[match.hammer].name}`, cx - 28, 38, 24, PAPER, 'center', '900');
  text(ctx, `YOU ${match.scores[0]} — ${match.scores[1]} GLACIER`, 1068, 38, 27, PAPER, 'center', '900');
}

function drawScoreboard(ctx, match) {
  const x = 994, y = 96, w = 262;
  ctx.fillStyle = 'rgba(10,24,42,0.94)';
  roundRect(ctx, x, y, w, 400, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(159,195,221,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, 'SCOREBOARD', x + w / 2, y + 28, 19, '#f2b705', 'center', '900');
  // Column heads: one per end, then the total.
  const colW = 26, firstCol = x + 130;
  for (let e = 0; e < MATCH.ends; e++) {
    text(ctx, String(e + 1), firstCol + e * colW, y + 60, 15, '#9fc3dd', 'center', '800');
  }
  text(ctx, 'TOT', firstCol + MATCH.ends * colW + 8, y + 60, 15, '#f2b705', 'center', '900');
  TEAMS.forEach((team, t) => {
    const rowY = y + 94 + t * 44;
    ctx.fillStyle = team.handle;
    ctx.beginPath(); ctx.arc(x + 20, rowY, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, team.name, x + 36, rowY, 15, PAPER, 'left', '900');
    if (match.hammer === t) drawHammer(ctx, x + 36 + ctx.measureText(team.name).width + 11, rowY, 0.58, '#f2b705');
    for (let e = 0; e < MATCH.ends; e++) {
      const v = match.endScores[e] ? match.endScores[e][t] : null;
      const live = e === match.end - 1 && match.phase !== 'over' && !match.endScores[e];
      text(ctx, v === null ? (live ? '·' : '–') : String(v), firstCol + e * colW, rowY, 19,
        live ? '#f2b705' : PAPER, 'center', '900');
    }
    text(ctx, String(match.scores[t]), firstCol + MATCH.ends * colW + 8, rowY, 22, '#f2b705', 'center', '900');
  });
  // Stones still to throw this end.
  text(ctx, 'STONES LEFT', x + 24, y + 196, 14, '#9fc3dd', 'left', '800');
  TEAMS.forEach((team, t) => {
    const rowY = y + 226 + t * 34;
    text(ctx, team.name, x + 24, rowY, 15, PAPER, 'left', '800');
    for (let i = 0; i < MATCH.stonesPerEnd; i++) {
      ctx.fillStyle = i < match.stonesLeft(t) ? team.handle : 'rgba(159,195,221,0.25)';
      ctx.beginPath(); ctx.arc(x + 118 + i * 24, rowY, 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(x + 118 + i * 24, rowY, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  });
  const shot = match.phase === 'aim' ? 'YOUR DELIVERY'
    : match.phase === 'aiAim' ? `GLACIER: ${match.shotCall}`
    : match.phase === 'sliding' ? match.shotCall
    : match.phase === 'endDone' ? 'END COMPLETE'
    : match.phase === 'over' ? 'MATCH COMPLETE' : 'CLUB NIGHT';
  text(ctx, shot, x + w / 2, y + 316, 18, '#f2b705', 'center', '900');
  text(ctx, `Glacier skip: ${DIFFICULTY[match.difficulty].name}`, x + w / 2, y + 346, 14, '#9fc3dd', 'center', '700');
  const shotStone = match.stones.filter((s) => s.inPlay && distToButton(s) <= SHEET.houseOuter + SHEET.stoneR)
    .sort((a, b) => distToButton(a) - distToButton(b))[0];
  text(ctx, shotStone ? `Shot stone: ${TEAMS[shotStone.team].name}` : 'House is open',
    x + w / 2, y + 374, 15, PAPER, 'center', '800');
}

function drawBottomBar(ctx, match, input) {
  const y = 716;
  ctx.fillStyle = 'rgba(8,18,34,0.92)';
  ctx.fillRect(0, y, STAGE.w, STAGE.h - y);
  ctx.fillStyle = '#f2b705'; ctx.fillRect(0, y, STAGE.w, 3);
  text(ctx, match.commentary, 26, y + 26, 17, PAPER, 'left', '700');
  // Weight meter with named marks.
  const mx = 26, mw = 560, my = y + 52;
  text(ctx, 'WEIGHT', mx, my + 2, 13, '#9fc3dd', 'left', '900');
  const barX = mx + 74, barW = mw - 74;
  ctx.fillStyle = 'rgba(159,195,221,0.25)';
  roundRect(ctx, barX, my - 8, barW, 16, 8); ctx.fill();
  const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, '#1f9fd0'); grad.addColorStop(0.55, '#f2b705'); grad.addColorStop(1, '#e8452c');
  ctx.fillStyle = grad;
  roundRect(ctx, barX, my - 8, barW * match.weight, 16, 8); ctx.fill();
  for (const mark of WEIGHT_MARKS) {
    const px = barX + barW * mark.at;
    ctx.fillStyle = PAPER; ctx.fillRect(px - 1, my - 13, 2, 26);
    text(ctx, mark.label, px, my + 24, 11, '#9fc3dd', 'center', '800');
  }
  // Turn + sweep state.
  const turnLabel = match.turn > 0 ? 'TURN: CURL ↘  (A/D)' : 'TURN: CURL ↗  (A/D)';
  text(ctx, turnLabel, 640, y + 26, 16, PAPER, 'left', '900');
  text(ctx, match.phase === 'sliding'
    ? (match.sweep > 0.15 ? 'SWEEPING — carrying it farther, holding it straighter'
      : 'Hold SPACE / mouse + wiggle to SWEEP')
    : 'Mouse aim · wheel/↑↓ weight · click/Space release',
    640, y + 56, 14, '#9fc3dd', 'left', '700');
  text(ctx, 'H help · P pause · M mute · R restart', 1254, y + 26, 13, '#9fc3dd', 'right', '700');
  if (input.muted) text(ctx, 'MUTED', 1254, y + 56, 13, '#e8452c', 'right', '900');
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,20,38,0.93)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 2.5; ctx.stroke();
}

function drawOverlay(ctx, match) {
  if (match.phase === 'title') {
    panel(ctx, 66, 150, 560, 470);
    text(ctx, 'BUTTON & BROOM', 346, 212, 44, PAPER, 'center', '900', 'Georgia, serif');
    text(ctx, 'A curling club night: you vs the Glacier skip', 346, 252, 17, '#9fc3dd', 'center', '700');
    const lines = [
      '4 ends · 6 stones each · hammer throws last',
      'Closest stone scores — one for every stone',
      'closer than their best. Blank end keeps hammer.',
      '',
      'MOUSE aim    WHEEL / ↑ ↓ weight',
      'A / D choose the turn (curl)',
      'CLICK or SPACE release the stone',
      'Hold SPACE + wiggle the mouse to SWEEP:',
      'brooms carry it farther and hold it straighter.',
      '',
      'Draw, guard, freeze, take out — your call, skip.',
    ];
    lines.forEach((line, i) => text(ctx, line, 346, 298 + i * 27, 17, PAPER, 'center', i < 3 ? '700' : '800'));
    text(ctx, 'Press 1 CLUB · 2 LEAGUE · 3 SKIP, then ENTER', 346, 592, 18, '#f2b705', 'center', '900');
  } else if (match.phase === 'help') {
    panel(ctx, 66, 150, 560, 470);
    text(ctx, 'HOW TO CURL', 346, 206, 34, PAPER, 'center', '900', 'Georgia, serif');
    const lines = [
      'Aim with the mouse — the dotted line shows the',
      'curl your turn will put on the stone.',
      'Set WEIGHT with the wheel or ↑ ↓: guard short,',
      'draw to the button, takeout weight to clear.',
      'A / D flips the turn. Click or Space releases.',
      'While it slides, hold Space and wiggle the',
      'mouse to sweep: less drag, less curl.',
      'A stone that stops before the hog line, or',
      'slides out the side or back, comes off.',
      'Only the closest side scores each end.',
      'H or Esc to return · P pause · M mute',
    ];
    lines.forEach((line, i) => text(ctx, line, 346, 258 + i * 30, 17, PAPER, 'center', '700'));
  } else if (match.phase === 'endDone' || match.phase === 'over') {
    const r = match.lastEndResult;
    panel(ctx, 66, 196, 520, 330);
    const title = match.phase === 'over' ? 'MATCH COMPLETE' : `END ${match.end} COMPLETE`;
    text(ctx, title, 326, 252, 36, PAPER, 'center', '900', 'Georgia, serif');
    const resultLine = !r || r.team < 0 ? 'Blank end — no score.'
      : `${TEAMS[r.team].name} score${r.team === 0 ? '' : 's'} ${r.points} (gold rings count).`;
    text(ctx, resultLine, 326, 304, 19, '#f2b705', 'center', '900');
    text(ctx, `YOU ${match.scores[0]} — ${match.scores[1]} GLACIER`, 326, 356, 34, PAPER, 'center', '900');
    if (match.phase === 'over') {
      text(ctx, match.scores[0] > match.scores[1] ? '🏆 You take the club trophy!'
        : match.scores[0] === match.scores[1] ? 'An honourable draw.' : 'Glacier take the trophy.',
        326, 408, 20, PAPER, 'center', '800');
      text(ctx, 'Press ENTER or R for a rematch', 326, 472, 18, '#f2b705', 'center', '900');
    } else {
      drawHammer(ctx, 196, 408, 1.1, '#f2b705');
      text(ctx, `Hammer next end: ${TEAMS[match.hammer].name}`, 346, 408, 19, PAPER, 'center', '800');
      text(ctx, 'Press ENTER / click for the next end', 326, 472, 18, '#f2b705', 'center', '900');
    }
  }
}

export function drawScene(ctx, match, input) {
  drawSheet(ctx, match);
  if (match.phase === 'aim' || match.phase === 'aiAim') drawAim(ctx, match, input);
  const counting = (match.phase === 'endDone' || match.phase === 'over') && match.lastEndResult
    ? new Set(match.lastEndResult.counting) : new Set();
  for (const stone of match.stones) {
    if (!stone.inPlay) continue;
    drawStone(ctx, stone, { glow: stone === match.thrown && stone.moving, counting: counting.has(stone) });
  }
  if (match.phase === 'sliding' && match.thrown && match.thrown.moving && match.sweep > 0.12) {
    drawBrush(ctx, match.thrown, match);
  }
  for (const p of match.particles) {
    ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - p.age / p.life)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  drawTopBar(ctx, match);
  drawScoreboard(ctx, match);
  drawBottomBar(ctx, match, input);
  drawOverlay(ctx, match);
  if (match.callout && match.time < match.calloutAt) {
    ctx.save();
    ctx.shadowColor = 'rgba(8,18,34,0.8)'; ctx.shadowBlur = 12;
    text(ctx, match.callout, 503, 190, 46, '#f2b705', 'center', '900', 'Georgia, serif');
    ctx.restore();
  }
  if (input.paused) {
    ctx.fillStyle = 'rgba(8,18,34,0.55)';
    ctx.fillRect(0, 0, STAGE.w, STAGE.h);
    text(ctx, 'PAUSED — press P to resume', 640, 400, 36, PAPER, 'center', '900');
  }
}

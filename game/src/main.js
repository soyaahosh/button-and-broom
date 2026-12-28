// Button & Broom — a curling club night in the browser.
// You skip the Ember stones against the Glacier AI over four ends:
// aim, weight, turn, release, then sweep it home. Static files only,
// no network, keyboard and mouse.

import { STAGE } from './config.js';
import { makeRng, seedFromQuery, shotFromQuery } from './rng.js';
import { ClubAudio } from './audio.js';
import { CurlingMatch } from './game.js';
import { ClubInput } from './input.js';
import { drawScene } from './render.js';
import { poseShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const rng = makeRng(seedFromQuery());
const audio = new ClubAudio();
const match = new CurlingMatch(rng, audio);

let input;
function onAction(action) {
  if (action === 'press' || action === 'confirm') {
    if (match.phase === 'title') { match.startMatch(); audio.uiClick(); }
    else if (match.phase === 'aim' && action === 'press') match.releasePlayer();
    else if (match.phase === 'endDone') { match.nextEnd(); audio.uiClick(); }
    else if (match.phase === 'over') { match.startMatch(); audio.uiClick(); }
    else if (match.phase === 'help') match.phase = match.returnPhase;
  } else if (action === 'help') {
    if (match.phase === 'help') match.phase = match.returnPhase;
    else { match.returnPhase = match.phase; match.phase = 'help'; }
  } else if (action === 'pause') {
    if (match.phase === 'help') match.phase = match.returnPhase;
    else input.paused = !input.paused;
  } else if (action === 'restart') {
    match.startMatch();
  }
  announce();
}

input = new ClubInput(canvas, match, audio, onAction);

// Screenshot scenes pose a real match state and hold it still.
const shotName = shotFromQuery();
let posed = null;
if (shotName) {
  posed = poseShot(match, shotName);
  if (posed) {
    input.mouseX = posed.mouseX;
    input.mouseY = posed.mouseY;
    input.mouseInSheet = true;
  }
}

function announce() {
  status.textContent = `End ${match.end}, hammer ${match.hammer === 0 ? 'you' : 'Glacier'}, `
    + `score you ${match.scores[0]}, Glacier ${match.scores[1]}. ${match.commentary}`;
}
announce();

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let last = performance.now();
let announcedPhase = match.phase;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (posed) {
    match.time += dt * 0.25;   // broom wiggle only; the pose holds
  } else if (!input.paused) {
    match.update(dt, input);
    input.decay(dt);
  }
  if (match.phase !== announcedPhase) {
    announcedPhase = match.phase;
    announce();
  }
  const scale = Math.min(canvas.width / STAGE.w, canvas.height / STAGE.h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#081222';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale,
    (canvas.width - STAGE.w * scale) / 2, (canvas.height - STAGE.h * scale) / 2);
  drawScene(ctx, match, input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for scripted playthrough checks in a headless browser.
window.buttonAndBroom = { match, input, audio };

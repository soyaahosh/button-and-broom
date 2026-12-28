// Match state for Button & Broom: four ends, six stones a side, the
// hammer passing to whoever did not score, proper house scoring.

import { SHEET, MATCH, TEAMS, DIFFICULTY, weightToSpeed } from './config.js';
import { makeStone, stepStones, cullStones, anyMoving } from './physics.js';
import { chooseShot, aiWantsSweep, distToButton, inHouse } from './ai.js';

export class CurlingMatch {
  constructor(rng, audio) {
    this.rng = rng;
    this.audio = audio;
    this.difficulty = 1;
    this.reset();
  }

  reset() {
    this.phase = 'title';       // title | aim | aiAim | sliding | endDone | over | help
    this.returnPhase = 'aim';
    this.end = 1;
    this.hammer = 0;            // you throw last in the first end
    this.scores = [0, 0];
    this.endScores = [];        // per end: [you, glacier]
    this.stones = [];
    this.thrown = null;
    this.turnTeam = 1;
    this.thrownCount = [0, 0];
    this.aimAngle = 0;
    this.weight = 0.40;
    this.turn = 1;              // +1 curls one way, -1 the other
    this.sweep = 0;
    this.brushTrail = [];       // polished streaks the brooms leave behind
    this.particles = [];
    this.callout = '';
    this.calloutAt = 0;
    this.commentary = 'Welcome to the Button & Broom club.';
    this.aiPlan = null;
    this.aiTimer = 0;
    this.settleTimer = 0;
    this.time = 0;
    this.lastEndResult = null;
    this.shotCall = '';
    this.removedThisShot = [];
  }

  startMatch() {
    const difficulty = this.difficulty;
    this.reset();
    this.difficulty = difficulty;
    this.beginEnd();
  }

  beginEnd() {
    this.stones = [];
    this.thrown = null;
    this.thrownCount = [0, 0];
    this.brushTrail = [];
    this.particles = [];
    // Whoever holds the hammer throws last, so the other side leads off.
    this.turnTeam = 1 - this.hammer;
    this.commentary = `End ${this.end}. ${TEAMS[this.hammer].name} hold${this.hammer === 0 ? '' : 's'} the hammer.`;
    this.nextThrow();
  }

  stonesLeft(team) { return MATCH.stonesPerEnd - this.thrownCount[team]; }
  totalLeft() { return this.stonesLeft(0) + this.stonesLeft(1); }

  nextThrow() {
    if (this.totalLeft() <= 0) { this.finishEnd(); return; }
    this.thrown = null;
    this.sweep = 0;
    if (TEAMS[this.turnTeam].human) {
      this.phase = 'aim';
      this.aimAngle = 0;
      this.commentary = this.hammer === 0 && this.stonesLeft(0) === 1
        ? 'Last stone — the hammer is yours. Make it count.'
        : 'Your stone. Aim, set the weight, pick a turn.';
    } else {
      this.phase = 'aiAim';
      this.aiTimer = 1.05;
      const skill = DIFFICULTY[this.difficulty];
      this.aiPlan = chooseShot(this.stones, this.turnTeam, {
        stonesLeft: this.stonesLeft(this.turnTeam),
        hammer: this.hammer === this.turnTeam,
        scoreDiff: this.scores[this.turnTeam] - this.scores[1 - this.turnTeam],
        end: this.end, ends: MATCH.ends,
      }, this.rng, skill);
      this.shotCall = this.aiPlan.call;
      this.commentary = `Glacier's skip calls ${this.aiPlan.call.toLowerCase()}.`;
    }
  }

  release(angle, speed, turn, call) {
    const stone = makeStone(this.turnTeam, SHEET.hackX, SHEET.centreY);
    stone.vx = Math.cos(angle) * speed;
    stone.vy = Math.sin(angle) * speed;
    stone.turn = turn;
    stone.moving = true;
    stone.thrown = true;
    this.stones.push(stone);
    this.thrown = stone;
    this.thrownCount[this.turnTeam]++;
    this.shotCall = call;
    this.removedThisShot = [];
    this.phase = 'sliding';
    this.settleTimer = 0;
    this.audio.release();
  }

  releasePlayer() {
    if (this.phase !== 'aim') return;
    const call = this.weight > 0.65 ? 'TAKEOUT WEIGHT'
      : this.weight < 0.32 ? 'GUARD WEIGHT' : 'DRAW WEIGHT';
    this.release(this.aimAngle, weightToSpeed(this.weight), this.turn, call);
    this.commentary = 'Away it goes — sweep to carry it, hold off to let it curl.';
  }

  update(dt, input) {
    this.time += dt;
    this.updateParticles(dt);
    if (this.phase === 'aiAim') {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0 && this.aiPlan) {
        this.release(this.aiPlan.angle, this.aiPlan.speed, this.aiPlan.turn, this.aiPlan.call);
        this.commentary = 'Glacier delivers…';
      }
      return;
    }
    if (this.phase !== 'sliding') { this.audio.setSlide(0, false); return; }

    const humanThrow = TEAMS[this.turnTeam].human;
    this.sweep = humanThrow ? input.sweep : aiWantsSweep(this.thrown, this.shotCall);
    const hits = stepStones(this.stones, this.thrown, this.sweep, dt);
    for (const hit of hits) {
      this.audio.clack(hit.strength);
      this.spray(hit.b.x, hit.b.y, Math.min(16, 4 + hit.strength / 40));
      if (hit.strength > 210) this.say('CRACK!', 0.9);
    }
    const removed = cullStones(this.stones, this.thrown);
    for (const s of removed) {
      this.removedThisShot.push(s);
      this.spray(s.x, Math.max(SHEET.top + 10, Math.min(SHEET.bottom - 10, s.y)), 10);
      if (s === this.thrown && !s.touched) { this.say('HOGGED!', 1.4); this.audio.hogged(); }
    }
    if (this.thrown && this.thrown.inPlay && this.thrown.moving) {
      this.recordBrush(this.thrown, this.sweep);
    }
    const speed = this.thrown && this.thrown.moving
      ? Math.hypot(this.thrown.vx, this.thrown.vy) : 0;
    this.audio.setSlide(speed, this.sweep > 0.25);

    if (!anyMoving(this.stones)) {
      this.settleTimer += dt;
      if (this.settleTimer > 0.55) this.afterShot();
    } else {
      this.settleTimer = 0;
    }
  }

  recordBrush(stone, sweep) {
    stone.trail.push({ x: stone.x, y: stone.y });
    if (stone.trail.length > 90) stone.trail.shift();
    if (sweep > 0.2) {
      const speed = Math.hypot(stone.vx, stone.vy) || 1;
      const ahead = 30;
      this.brushTrail.push({
        x: stone.x + (stone.vx / speed) * ahead,
        y: stone.y + (stone.vy / speed) * ahead,
        angle: Math.atan2(stone.vy, stone.vx),
        strength: sweep, born: this.time,
      });
      if (this.brushTrail.length > 260) this.brushTrail.shift();
    }
  }

  afterShot() {
    this.audio.setSlide(0, false);
    const knockedOut = this.removedThisShot.filter((s) => s !== this.thrown);
    const enemyOut = knockedOut.filter((s) => s.team !== this.turnTeam).length;
    if (enemyOut >= 2) this.say('DOUBLE TAKEOUT!', 1.8);
    else if (enemyOut === 1) this.say('TAKEOUT!', 1.4);
    else if (this.thrown && inHouse(this.thrown) && distToButton(this.thrown) < 34) {
      this.say('ON THE BUTTON!', 1.6);
    }
    this.turnTeam = 1 - this.turnTeam;
    // A side that has thrown all its stones sits out; alternate otherwise.
    if (this.stonesLeft(this.turnTeam) <= 0 && this.totalLeft() > 0) {
      this.turnTeam = 1 - this.turnTeam;
    }
    this.nextThrow();
  }

  // Proper curling scoring: only stones touching the house count, and
  // only the side with the closest stone scores — one per stone that
  // sits closer than the other side's best.
  scoreEnd() {
    const counting = this.stones.filter(inHouse)
      .sort((a, b) => distToButton(a) - distToButton(b));
    if (counting.length === 0) return { team: -1, points: 0, counting: [] };
    const team = counting[0].team;
    const bestOther = counting.find((s) => s.team !== team);
    const limit = bestOther ? distToButton(bestOther) : Infinity;
    const scorers = counting.filter((s) => s.team === team && distToButton(s) < limit);
    return { team, points: scorers.length, counting: scorers };
  }

  finishEnd() {
    const result = this.scoreEnd();
    this.lastEndResult = result;
    const row = [0, 0];
    if (result.team >= 0) {
      row[result.team] = result.points;
      this.scores[result.team] += result.points;
      this.hammer = 1 - result.team;      // hammer passes to the side scored on
      this.commentary = `${TEAMS[result.team].name} score${result.team === 0 ? '' : 's'} ${result.points}.`;
      this.audio.scoreChime(result.points);
    } else {
      this.commentary = 'Blank end — the hammer stays where it is.';
    }
    this.endScores.push(row);
    this.phase = this.end >= MATCH.ends ? 'over' : 'endDone';
    if (this.phase === 'over') {
      const won = this.scores[0] > this.scores[1];
      this.commentary = this.scores[0] === this.scores[1]
        ? 'All square. The clubhouse calls it an honourable draw.'
        : won ? 'You take the match — brooms up!' : 'Glacier take the match. Rematch?';
      this.audio.fanfare(won);
    }
  }

  nextEnd() {
    if (this.phase !== 'endDone') return;
    this.end++;
    this.beginEnd();
  }

  say(text, seconds) {
    this.callout = text;
    this.calloutAt = this.time + seconds;
  }

  spray(x, y, count) {
    for (let i = 0; i < count; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const v = this.rng.range(20, 130);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: this.rng.range(0.25, 0.7), age: 0,
      });
    }
  }

  updateParticles(dt) {
    for (const p of this.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.particles = this.particles.filter((p) => p.age < p.life);
  }
}

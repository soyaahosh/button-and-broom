// Keyboard and mouse for Button & Broom: aim, weight, turn, release,
// and the frantic wiggle that makes sweeping work.

import { SHEET, STAGE } from './config.js';

export class ClubInput {
  constructor(canvas, match, audio, onAction) {
    this.canvas = canvas;
    this.match = match;
    this.audio = audio;
    this.onAction = onAction;
    this.mouseX = SHEET.teeX;
    this.mouseY = SHEET.centreY;
    this.mouseInSheet = false;
    this.mouseDown = false;
    this.spaceDown = false;
    this.wiggle = 0;          // recent mouse travel, feeds sweep strength
    this.paused = false;
    this.muted = false;
    this.bind();
  }

  toStage(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / STAGE.w, rect.height / STAGE.h);
    const ox = (rect.width - STAGE.w * scale) / 2;
    const oy = (rect.height - STAGE.h * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  bind() {
    const m = this.match;
    this.canvas.addEventListener('mousemove', (e) => {
      const p = this.toStage(e);
      this.wiggle = Math.min(1.4, this.wiggle + Math.hypot(p.x - this.mouseX, p.y - this.mouseY) / 130);
      this.mouseX = p.x; this.mouseY = p.y;
      this.mouseInSheet = p.x > SHEET.left && p.x < SHEET.right && p.y > SHEET.top && p.y < SHEET.bottom;
      if (m.phase === 'aim') {
        const angle = Math.atan2(p.y - SHEET.centreY, Math.max(60, p.x - SHEET.hackX));
        m.aimAngle = Math.max(-0.30, Math.min(0.30, angle));
      }
    });
    this.canvas.addEventListener('mousedown', (e) => {
      this.audio.unlock();
      this.mouseDown = true;
      this.onAction('press');
    });
    window.addEventListener('mouseup', () => { this.mouseDown = false; });
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (m.phase === 'aim') {
        m.weight = Math.max(0.02, Math.min(1, m.weight - Math.sign(e.deltaY) * 0.035));
      }
    }, { passive: false });
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
      this.audio.unlock();
      if (key === ' ') {
        if (!this.spaceDown) this.onAction('press');
        this.spaceDown = true;
      } else if (key === 'arrowup' || key === 'w') {
        if (m.phase === 'aim') m.weight = Math.min(1, m.weight + 0.03);
      } else if (key === 'arrowdown' || key === 's') {
        if (m.phase === 'aim') m.weight = Math.max(0.02, m.weight - 0.03);
      } else if (key === 'a' || key === 'arrowleft') {
        if (m.phase === 'aim' && m.turn !== -1) { m.turn = -1; this.audio.turnTick(); }
      } else if (key === 'd' || key === 'arrowright') {
        if (m.phase === 'aim' && m.turn !== 1) { m.turn = 1; this.audio.turnTick(); }
      } else if (key === 'enter') {
        this.onAction('confirm');
      } else if (key === 'h') {
        this.onAction('help');
      } else if (key === 'p' || key === 'escape') {
        this.onAction('pause');
      } else if (key === 'm') {
        this.muted = this.audio.toggleMute();
      } else if (key === 'r') {
        this.onAction('restart');
      } else if (['1', '2', '3'].includes(key)) {
        m.difficulty = Number(key) - 1;
        this.audio.uiClick();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === ' ') this.spaceDown = false;
    });
  }

  // Sweep strength 0..1: holding the broom down is the base, wiggling
  // the mouse across the ice is what really polishes it.
  get sweep() {
    const holding = this.spaceDown || this.mouseDown;
    if (!holding) return 0;
    return Math.max(0.45, Math.min(1, 0.45 + this.wiggle));
  }

  decay(dt) {
    this.wiggle = Math.max(0, this.wiggle - dt * 2.6);
  }
}

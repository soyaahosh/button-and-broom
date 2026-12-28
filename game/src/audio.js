// Button & Broom sound: everything is synthesised with WebAudio —
// the granite rumble, broom swish, stone clack and clubhouse chimes.
// No audio files, nothing fetched.

export class ClubAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.rumbleGain = null;
    this.swishGain = null;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.8;
    this.master.connect(this.ctx.destination);
    this.rumbleGain = this.loopNoise(180, 'lowpass', 0.0);
    this.swishGain = this.loopNoise(2600, 'bandpass', 0.0);
  }

  loopNoise(freq, type, level) {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;      // brownish, like granite on pebble
      data[i] = type === 'lowpass' ? last * 3.2 : white * 0.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = freq;
    const gain = ctx.createGain(); gain.gain.value = level;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    return gain;
  }

  setSlide(speed, sweeping) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rumble = this.muted ? 0 : Math.min(0.30, speed / 1600);
    const swish = this.muted ? 0 : (sweeping ? 0.16 : 0);
    this.rumbleGain.gain.setTargetAtTime(rumble, t, 0.08);
    this.swishGain.gain.setTargetAtTime(swish, t, 0.05);
  }

  tone(freq, dur, type = 'sine', vol = 0.18, when = 0, glideTo = null) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  clack(strength) {
    // Granite on granite: a short bright knock with a low body thump.
    const v = Math.min(0.5, 0.12 + strength / 900);
    this.tone(1900 + Math.random() * 500, 0.09, 'triangle', v);
    this.tone(240, 0.14, 'sine', v * 0.8, 0, 120);
  }

  release() { this.tone(520, 0.16, 'sine', 0.10, 0, 340); }
  uiClick() { this.tone(880, 0.07, 'triangle', 0.10); }
  turnTick() { this.tone(660, 0.05, 'square', 0.04); }
  hogged() { this.tone(300, 0.35, 'sawtooth', 0.08, 0, 170); }

  scoreChime(points) {
    const base = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < Math.min(4, 1 + points); i++) {
      this.tone(base[i], 0.5, 'triangle', 0.16, i * 0.11);
    }
  }

  fanfare(won) {
    const notes = won ? [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5]
                      : [392, 349.23, 329.63, 261.63];
    notes.forEach((n, i) => this.tone(n, 0.55, 'triangle', 0.17, i * 0.16));
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.setSlide(0, false);
    return this.muted;
  }
}

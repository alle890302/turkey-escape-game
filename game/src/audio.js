// WebAudio synth sounds only — no audio files. Everything is guarded so the
// game runs silent (never crashes) where audio is unavailable, e.g. headless.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx || this.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    } catch (e) {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.5, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (e) {
      /* silent */
    }
  }

  noise(dur, vol = 0.4, freq = 1200, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.value = vol;
      src.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      src.start(t0);
    } catch (e) {
      /* silent */
    }
  }

  // The turkey's own voice: a wobbly two-note gobble.
  gobble() {
    this.tone(320, 0.09, 'square', 0.25, 180);
    this.tone(300, 0.09, 'square', 0.25, 150, 0.09);
    this.tone(340, 0.12, 'square', 0.22, 200, 0.18);
  }

  chime() {
    this.tone(880, 0.12, 'sine', 0.4);
    this.tone(1318, 0.18, 'sine', 0.35, null, 0.07);
  }

  featherChime() {
    this.tone(660, 0.12, 'sine', 0.4);
    this.tone(990, 0.12, 'sine', 0.35, null, 0.08);
    this.tone(1320, 0.2, 'sine', 0.35, null, 0.16);
  }

  whoosh() {
    this.noise(0.28, 0.5, 2600);
  }

  thud() {
    this.tone(90, 0.18, 'sine', 0.6, 45);
    this.noise(0.12, 0.4, 300);
  }

  hiss() {
    this.noise(0.5, 0.22, 5200);
  }

  sting() {
    this.tone(220, 0.3, 'sawtooth', 0.35, 110);
    this.tone(233, 0.3, 'sawtooth', 0.3, 116, 0.02);
  }

  heartbeat() {
    this.tone(70, 0.1, 'sine', 0.7, 50);
    this.tone(65, 0.12, 'sine', 0.6, 45, 0.16);
  }

  fanfare() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this.tone(n, 0.22, 'triangle', 0.45, null, i * 0.13));
    this.tone(1318, 0.5, 'triangle', 0.4, null, 0.55);
  }
}

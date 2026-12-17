// Tiny procedural sound design (no assets): ball contact thump, platform pass,
// floor bounce and rating chimes, all synthesised with Web Audio.
export class GameAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noise = null;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(this.ctx.destination);
      // 1 s of white noise
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.noise = buf;
    } catch (e) { this.ctx = null; }
  }

  _noiseBurst({ dur = 0.12, freq = 1200, q = 0.8, gain = 0.4, type = 'bandpass' }) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filt = this.ctx.createBiquadFilter();
    filt.type = type; filt.frequency.value = freq; filt.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    src.connect(filt); filt.connect(g); g.connect(this.master);
    src.start(now); src.stop(now + dur + 0.02);
  }

  _tone({ freq = 440, dur = 0.2, gain = 0.2, type = 'sine', slideTo = null, delay = 0 }) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(now); osc.stop(now + dur + 0.02);
  }

  hit(speed = 15) {
    const k = Math.min(1, speed / 25);
    this._tone({ freq: 130 + k * 60, slideTo: 55, dur: 0.16, gain: 0.5, type: 'sine' });
    this._noiseBurst({ dur: 0.07 + 0.04 * (1 - k), freq: 1400 + k * 1200, q: 0.7, gain: 0.35 });
  }

  pass(quality = 2) {
    this._noiseBurst({ dur: 0.09, freq: 900, q: 1.1, gain: 0.42, type: 'bandpass' });
    this._tone({ freq: 190, slideTo: 120, dur: 0.1, gain: 0.3, type: 'sine' });
    if (quality >= 2) this._tone({ freq: 660, dur: 0.18, gain: 0.06, type: 'triangle', delay: 0.03 });
  }

  bounce() {
    this._tone({ freq: 150, slideTo: 70, dur: 0.1, gain: 0.22, type: 'sine' });
    this._noiseBurst({ dur: 0.05, freq: 1800, q: 1.0, gain: 0.14 });
  }

  chime(rating) {
    if (rating === 'perfect') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this._tone({ freq: f, dur: 0.3, gain: 0.11, type: 'triangle', delay: i * 0.07 }));
    } else if (rating === 'good') {
      [523.25, 659.25].forEach((f, i) => this._tone({ freq: f, dur: 0.26, gain: 0.1, type: 'triangle', delay: i * 0.08 }));
    } else if (rating === 'reach') {
      this._tone({ freq: 392, dur: 0.22, gain: 0.09, type: 'triangle' });
    } else {
      this._tone({ freq: 196, slideTo: 147, dur: 0.3, gain: 0.1, type: 'sine' });
    }
  }

  tick() { this._tone({ freq: 880, dur: 0.07, gain: 0.06, type: 'sine' }); }
}

// audio.js — all sound is synthesized with WebAudio: no audio files, no
// network. Punch thumps, block clicks, the KO boom, and a quiet hand-drum
// loop that keeps the courtyard alive. Audio starts only after a user
// gesture (the browser rule), and every call is guarded so the game never
// breaks when audio is unavailable.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.musicOn = true;
    this._musicTimer = null;
    this._beat = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.startMusic();
    } catch {
      this.ctx = null;
    }
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  _noise(dur, vol, lowpass) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t);
  }

  hit(kind) {
    if (kind === 'heavy') { this._noise(0.16, 0.5, 900); this._tone(110, 0.18, 'sine', 0.5, 45); }
    else if (kind === 'special') { this._noise(0.28, 0.55, 1400); this._tone(90, 0.3, 'sine', 0.55, 35); this._tone(620, 0.12, 'triangle', 0.18, 180); }
    else { this._noise(0.08, 0.35, 1600); this._tone(180, 0.08, 'sine', 0.3, 90); }
  }

  block() { this._tone(880, 0.06, 'square', 0.12); this._noise(0.05, 0.2, 3000); }
  jump() { this._noise(0.12, 0.12, 800); }
  ko() {
    this._noise(0.7, 0.7, 500);
    this._tone(70, 0.7, 'sine', 0.7, 28);
    this._tone(440, 0.25, 'triangle', 0.2, 110);
  }
  roundStart() { this._tone(523, 0.12, 'triangle', 0.25); this._tone(784, 0.2, 'triangle', 0.25); }
  ui() { this._tone(660, 0.07, 'triangle', 0.18); }
  crumble() { this._noise(0.4, 0.3, 400); }

  // A slow hand-drum loop: low drum on the beat, a soft tick between.
  startMusic() {
    if (!this.ctx || this._musicTimer) return;
    this._musicTimer = setInterval(() => {
      if (!this.musicOn || !this.ctx || this.ctx.state !== 'running') return;
      this._beat++;
      if (this._beat % 2 === 1) { this._tone(95, 0.22, 'sine', 0.16, 55); }
      else { this._tone(140, 0.1, 'sine', 0.07, 90); }
      if (this._beat % 8 === 0) this._tone(392, 0.3, 'triangle', 0.05, 330);
    }, 420);
  }
}

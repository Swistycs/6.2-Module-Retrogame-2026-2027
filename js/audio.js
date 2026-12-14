// Alle geluiden worden live gemaakt met de Web Audio API: geen geluidsbestanden nodig.
const Sfx = {
  ctx: null,

  unlock() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        return;
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },

  // Eén toon: frequentie, duur, golfvorm, volume en eventueel een glijdende toonhoogte
  tone(freq, dur, type = 'square', vol = 0.06, slide = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  },

  // Ruis, voor explosies
  noise(dur, vol = 0.1, cutoff = 1200) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t);
  },

  shoot() {
    this.noise(0.12, 0.12, 3000);
    this.tone(880, 0.12, 'square', 0.06, -700);
  },
  empty() {
    this.tone(120, 0.05, 'square', 0.05);
  },
  door() {
    this.noise(0.5, 0.06, 400);
    this.tone(90, 0.5, 'sawtooth', 0.04, 40);
  },
  hit() {
    this.tone(900, 0.04, 'square', 0.03);
  },
  kill() {
    this.noise(0.15, 0.1);
    this.tone(380, 0.12, 'square', 0.05, -280);
  },
  hurt() {
    this.noise(0.5, 0.2, 600);
    this.tone(160, 0.5, 'sawtooth', 0.12, -120);
  },
  wave() {
    [440, 550, 660, 880].forEach((f, i) => setTimeout(() => this.tone(f, 0.12, 'square', 0.05), i * 90));
  },
  gameOver() {
    [440, 330, 220, 110].forEach((f, i) => setTimeout(() => this.tone(f, 0.25, 'triangle', 0.1), i * 180));
  },
};

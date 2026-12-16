// Alle geluiden worden live gemaakt met de Web Audio API: geen geluidsbestanden nodig.
const Sfx = {
  ctx: null,
  muted: false,
  ambient: null,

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
    if (!this.ctx || this.muted) return;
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

  // Ruis, voor explosies en schoten
  noise(dur, vol = 0.1, cutoff = 1200) {
    if (!this.ctx || this.muted) return;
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

  // Een rijtje tonen na elkaar (melodietje)
  melody(freqs, gap, dur, type = 'square', vol = 0.05) {
    freqs.forEach((f, i) => setTimeout(() => this.tone(f, dur, type, vol), i * gap));
  },

  // --- speler ---
  shoot() { this.noise(0.12, 0.12, 3000); this.tone(880, 0.12, 'square', 0.06, -700); },
  rifle() { this.noise(0.06, 0.08, 4000); this.tone(620, 0.07, 'sawtooth', 0.04, -420); },
  rotor() { this.noise(0.05, 0.09, 5000); this.tone(300, 0.05, 'square', 0.04, -150); },
  swing() { this.noise(0.12, 0.08, 6000); },
  stab() { this.noise(0.07, 0.14, 1200); this.tone(110, 0.06, 'square', 0.05); },
  empty() { this.tone(120, 0.05, 'square', 0.05); },
  hurt() { this.noise(0.3, 0.15, 600); this.tone(160, 0.3, 'sawtooth', 0.1, -100); },
  die() { this.noise(1.2, 0.2, 500); this.tone(200, 1.2, 'sawtooth', 0.12, -170); },

  // --- wereld ---
  door() { this.noise(0.5, 0.06, 400); this.tone(90, 0.5, 'sawtooth', 0.04, 40); },
  menuMove() { this.tone(440, 0.04, 'square', 0.04); },
  menuSelect() { this.melody([523, 784], 60, 0.07); },
  locked() { this.melody([150, 110], 120, 0.12, 'square', 0.06); },
  pickup() { this.melody([660, 990], 60, 0.08); },
  key() { this.melody([523, 659, 784, 1046], 70, 0.1); },
  secret() {
    this.noise(1.0, 0.08, 300); // zwaar schuivend paneel
    this.melody([392, 494, 587, 784, 988], 90, 0.15, 'triangle', 0.07);
  },
  levelDone() { this.melody([440, 550, 660, 880, 1100], 110, 0.14); },
  gameOver() { this.melody([440, 330, 220, 110], 180, 0.25, 'triangle', 0.1); },

  // --- vijanden ---
  alert(type) {
    if (type === 'boss') { this.melody([110, 98, 82], 220, 0.3, 'sawtooth', 0.1); this.noise(0.9, 0.12, 250); return; }
    if (type === 'drone') { this.melody([1400, 1800, 1400], 60, 0.05, 'square', 0.03); return; }
    if (type === 'heavy') { this.tone(80, 0.6, 'sawtooth', 0.12, -40); this.noise(0.6, 0.12, 300); }
    else if (type === 'officer') this.melody([600, 900], 80, 0.08, 'square', 0.05);
    else { this.tone(180, 0.3, 'sawtooth', 0.07, -80); this.noise(0.2, 0.05, 1500); }
  },
  enemyShoot() { this.tone(1200, 0.18, 'sawtooth', 0.04, -900); },
  enemyPain() { this.tone(260, 0.08, 'square', 0.05, -100); },
  enemyDie() { this.noise(0.35, 0.15, 900); this.tone(200, 0.35, 'sawtooth', 0.08, -160); },
  melee() { this.noise(0.08, 0.15, 2500); this.tone(140, 0.08, 'square', 0.06); },

  // Baslijntjes per deck: 16 stappen, elk getal is een toon (halve tonen boven A, 55 Hz), null = stil
  music: [
    [0, null, 0, null, 12, null, 0, null, 3, null, 0, null, 7, null, 5, null],   // hangar: rustig
    [0, null, null, 3, null, null, 7, null, null, 6, null, null, 3, null, null, null], // lab: unheimisch
    [0, 0, 12, 0, 0, 10, 0, 0, 7, 0, 0, 8, 0, 7, 5, 3],                            // reactor: opgejaagd
    [0, null, 7, null, 3, null, 7, null, 0, null, 8, null, 7, null, 3, null],     // verblijven: dreigend
    [0, 0, 0, 12, 0, 0, 10, 0, 0, 0, 0, 12, 0, 15, 12, 10],                       // brug: eindstrijd
  ],
  musicTimer: null,

  // Speelt het baslijntje van een deck: elke 150 ms één stap, en dan opnieuw vanaf het begin
  startMusic(deck) {
    const pattern = this.music[deck] || this.music[0];
    let step = 0;
    this.musicTimer = setInterval(() => {
      const n = pattern[step % pattern.length];
      if (n !== null) this.tone(55 * Math.pow(2, n / 12), 0.14, 'triangle', 0.05);
      step++;
    }, 150);
  },

  // Laag, onheilspellend gebrom op de achtergrond van het station, plus het baslijntje
  startAmbient(deck = 0) {
    if (!this.ctx || this.ambient || this.muted) return;
    this.startMusic(deck);
    const gain = this.ctx.createGain();
    gain.gain.value = 0.035;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220;
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    o1.type = o2.type = 'sawtooth';
    o1.frequency.value = 55;
    o2.frequency.value = 55.6; // net iets anders: dat geeft een zwevend geluid
    const lfo = this.ctx.createOscillator(); // laat het filter langzaam open en dicht gaan
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.15;
    lfoGain.gain.value = 120;
    lfo.connect(lfoGain).connect(filter.frequency);
    o1.connect(filter);
    o2.connect(filter);
    filter.connect(gain).connect(this.ctx.destination);
    [o1, o2, lfo].forEach((o) => o.start());
    this.ambient = { gain, nodes: [o1, o2, lfo] };
  },

  stopAmbient() {
    clearInterval(this.musicTimer);
    this.musicTimer = null;
    if (!this.ambient) return;
    const t = this.ctx.currentTime;
    this.ambient.gain.gain.setValueAtTime(this.ambient.gain.gain.value, t);
    this.ambient.gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    this.ambient.nodes.forEach((o) => o.stop(t + 0.6));
    this.ambient = null;
  },
};

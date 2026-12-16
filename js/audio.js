// Geluid met de Web Audio API: geen geluidsbestanden nodig.
// De effecten (schoten, deuren, stemmen) worden in sounds.js uitgerekend en hier afgespeeld.
// De melodietjes en de achtergrondmuziek maken we live met tone().
const Sfx = {
  ctx: null,
  muted: false,
  ambient: null,
  buffers: {}, // naam -> AudioBuffer met het uitgerekende geluid

  unlock() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        return;
      }
      this.build();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },

  // Alle recepten uit sounds.js één keer uitrekenen
  build() {
    for (const name in SOUND_RECIPES) {
      const samples = SOUND_RECIPES[name]();
      const buffer = this.ctx.createBuffer(1, samples.length, RATE);
      buffer.copyToChannel(samples, 0);
      this.buffers[name] = buffer;
    }
  },

  // Speel een uitgerekend geluid af. De toonhoogte varieert een beetje, zodat
  // tien schoten achter elkaar niet precies hetzelfde klinken.
  play(name, vol = 0.5, vary = 0.06) {
    const buffer = this.buffers[name] || this.variant(name);
    if (!this.ctx || this.muted || !buffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = 1 + (Math.random() * 2 - 1) * vary;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(gain).connect(this.ctx.destination);
    src.start();
  },

  // Kies willekeurig een van de varianten naam_0, naam_1, ... (zoals de kreten uit speech.js)
  variant(name) {
    let count = 0;
    while (this.buffers[name + '_' + count]) count++;
    return count ? this.buffers[name + '_' + Math.floor(Math.random() * count)] : null;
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
  shoot() { this.play('pistol', 0.6); },
  rifle() { this.play('plasma', 0.45); },
  rotor() { this.play('rotor', 0.4, 0.1); },
  swing() { this.play('swing', 0.35); },
  stab() { this.play('stab', 0.6); },
  empty() { this.play('empty', 0.4, 0); },
  hurt() { this.play('hurt', 0.6, 0.1); },
  die() { this.play('die', 0.7, 0); },

  // --- wereld ---
  door() { this.play('door', 0.35, 0.04); },
  menuMove() { this.tone(440, 0.04, 'square', 0.04); },
  menuSelect() { this.melody([523, 784], 60, 0.07); },
  locked() { this.play('locked', 0.3, 0); },
  // kind = soort spul: elk soort heeft zijn eigen geluid
  pickup(kind) {
    if (kind === 'ammo' || kind === 'clip') this.play('ammo', 0.5);
    else if (kind === 'medkit') this.play('health', 0.4, 0);
    else if (kind === 'chip') this.play('treasure', 0.35);
    else if (kind === 'rifle' || kind === 'rotor') this.play('weapon', 0.5, 0);
    else this.melody([660, 990], 60, 0.08); // extra leven
  },
  key() { this.melody([523, 659, 784, 1046], 70, 0.1); },
  secret() {
    this.play('secret', 0.5, 0);
    this.melody([392, 494, 587, 784, 988], 90, 0.15, 'triangle', 0.07);
  },
  levelDone() { this.melody([440, 550, 660, 880, 1100], 110, 0.14); },
  gameOver() { this.melody([440, 330, 220, 110], 180, 0.25, 'triangle', 0.1); },

  // --- vijanden: elk type heeft een eigen stem (zie sounds.js) ---
  alert(type) {
    this.play('alert_' + type, 0.55, 0.08);
  },
  enemyShoot() { this.play('enemyShot', 0.25, 0.1); },
  enemyPain(type) {
    this.play('pain_' + type, 0.45, 0.1);
  },
  enemyDie(type) { this.play('die_' + type, 0.6, 0.06); },
  melee() { this.play('melee', 0.6); },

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

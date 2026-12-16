// Recepten voor alle geluidseffecten. Geen geluidsbestanden: elk geluid wordt hier
// sample voor sample uitgerekend, één keer bij het opstarten (zie Sfx.build in audio.js).
//
// Om het te laten klinken als vroege jaren 90 maken we de geluiden expres "slechter":
//   - maar 11025 samples per seconde (in plaats van 44100)
//   - maar 8 bits per sample (256 mogelijke waarden): dat geeft het kraakje
//
// Bouwstenen:
//   noise()            ruis (een willekeurig getal tussen -1 en 1)
//   decay(t, speed)    volume dat snel wegzakt: 1 bij t = 0, daarna steeds minder
//   Lowpass            filter dat hoge tonen weghaalt (ruis wordt "dof")
//   voice(...)         een stem: zoemtoon door twee formanten (klankkleuren van een klinker)

const RATE = 11025;

const noise = () => Math.random() * 2 - 1;
const decay = (t, speed) => Math.exp(-t * speed);
const softClip = (v) => Math.tanh(v); // te harde pieken netjes afronden

// Eenvoudig laagdoorlaatfilter: hoe kleiner a, hoe doffer het geluid
class Lowpass {
  constructor(a) { this.a = a; this.y = 0; }
  next(x, a = this.a) { this.y += a * (x - this.y); return this.y; }
}

// Resonator: laat één frequentie (een formant) hard doorklinken
class Formant {
  constructor() { this.y1 = 0; this.y2 = 0; }
  next(x, freq, width) {
    const r = Math.exp((-Math.PI * width) / RATE);
    const c = 2 * r * Math.cos((2 * Math.PI * freq) / RATE);
    const y = x * (1 - r) + c * this.y1 - r * r * this.y2;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

// Maak een geluid van dur seconden. fill(t, i) geeft de waarde voor één sample.
function makeSound(dur, fill) {
  const n = Math.floor(dur * RATE);
  const out = new Float32Array(n);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    out[i] = fill(i / RATE, i);
    peak = Math.max(peak, Math.abs(out[i]));
  }
  // even hard maken (normaliseren) en terugbrengen naar 8 bits
  const scale = peak > 0 ? 0.95 / peak : 1;
  for (let i = 0; i < n; i++) out[i] = Math.round(out[i] * scale * 127) / 127;
  return out;
}

// Een stem zonder woorden: f0(t) = toonhoogte, vowel(t) = [F1, F2] klinker, env(t) = volume
function voice(dur, f0, vowel, env, breath = 0.15) {
  let phase = 0;
  const a = new Formant(), b = new Formant();
  return makeSound(dur, (t) => {
    phase += (f0(t) * (1 + noise() * 0.02)) / RATE; // een klein beetje trillen: klinkt menselijker
    const pulse = (phase % 1) * 2 - 1;               // zaagtand: lijkt op trillende stembanden
    const src = pulse + noise() * breath;            // plus wat adem
    const [f1, f2] = vowel(t);
    return (a.next(src, f1, 90) + b.next(src, f2, 120) * 0.6) * env(t);
  });
}

// Twee klinkers waartussen we schuiven: [F1, F2] in Hz
const VOWEL = { ah: [800, 1250], uh: [550, 1000], oh: [500, 850], eh: [600, 1700] };
const mix = (v1, v2, f) => [v1[0] + (v2[0] - v1[0]) * f, v1[1] + (v2[1] - v1[1]) * f];

// Kreet van een vijand. Lage stem = zware vijand.
function bark(pitch, dur) {
  return voice(dur,
    (t) => pitch * (1 + 0.25 * Math.sin(Math.min(1, t / dur) * Math.PI)), // toon gaat even omhoog
    (t) => mix(VOWEL.eh, VOWEL.ah, Math.min(1, t / (dur * 0.4))),
    (t) => Math.min(1, t * 40) * decay(Math.max(0, t - dur * 0.5), 12),
    0.35);
}
function groan(pitch, dur) {
  return voice(dur,
    (t) => pitch * (1.3 - 0.6 * (t / dur)),                               // zakt weg
    (t) => mix(VOWEL.ah, VOWEL.oh, t / dur),
    (t) => Math.min(1, t * 30) * (1 - t / dur),
    0.25);
}
function grunt(pitch) {
  return voice(0.16, () => pitch, () => VOWEL.uh, (t) => Math.min(1, t * 60) * decay(t, 18), 0.3);
}

// Een knal: scherpe tik + ruis + lage dreun
function gunshot(dur, crackSpeed, bodySpeed, thumpHz, dull) {
  const body = new Lowpass(dull);
  let phase = 0;
  return makeSound(dur, (t) => {
    phase += (thumpHz * (1 + 2 * decay(t, 30))) / RATE;
    const crack = noise() * decay(t, crackSpeed);
    const rumble = body.next(noise()) * 3 * decay(t, bodySpeed);
    const thump = Math.sin(phase * 2 * Math.PI) * decay(t, bodySpeed * 1.2);
    return softClip((crack * 0.7 + rumble + thump) * 1.4);
  });
}

// Alle geluiden, op naam. Wordt pas uitgevoerd in Sfx.build().
const SOUND_RECIPES = {
  // --- wapens ---
  pistol: () => gunshot(0.35, 70, 11, 70, 0.18),
  rotor: () => gunshot(0.13, 90, 30, 110, 0.3),
  plasma: () => { // het geweer: knal met een dalende zap erdoorheen
    let phase = 0;
    return makeSound(0.28, (t) => {
      phase += (300 + 1400 * decay(t, 18)) / RATE;
      const zap = (phase % 1 < 0.5 ? 1 : -1) * decay(t, 12);
      return softClip(zap * 0.6 + noise() * decay(t, 55));
    });
  },
  swing: () => { // mes door de lucht: ruis die opzwelt en wegzakt
    const lp = new Lowpass(0.1);
    return makeSound(0.2, (t) => lp.next(noise(), 0.05 + 0.5 * Math.sin((t / 0.2) * Math.PI)) * Math.sin((t / 0.2) * Math.PI));
  },
  stab: () => { const lp = new Lowpass(0.2); return makeSound(0.15, (t) => Math.sin(t * 90 * 2 * Math.PI) * decay(t, 25) + lp.next(noise()) * 2 * decay(t, 40)); },
  empty: () => makeSound(0.06, (t) => noise() * decay(t, 200) + (Math.sin(t * 1500 * 2 * Math.PI) > 0 ? 0.4 : -0.4) * decay(t, 120)),

  // --- de wereld ---
  door: () => { // motor die zoemt, gerommel, en een klap als hij stopt
    const lp = new Lowpass(0.04);
    let phase = 0;
    return makeSound(0.9, (t) => {
      phase += (50 + 25 * t) / RATE;
      const on = Math.min(1, t * 20) * (t < 0.75 ? 1 : decay(t - 0.75, 30));
      const motor = ((phase % 1) * 2 - 1) * 0.5 + lp.next(noise()) * 4;
      const clunk = t > 0.72 ? Math.sin((t - 0.72) * 80 * 2 * Math.PI) * decay(t - 0.72, 25) * 1.5 : 0;
      return softClip(motor * on + clunk);
    });
  },
  locked: () => makeSound(0.32, (t) => {
    const on = t < 0.12 || (t > 0.18 && t < 0.3) ? 1 : 0;
    return (Math.sin(t * 110 * 2 * Math.PI) > 0 ? 0.6 : -0.6) * on;
  }),
  secret: () => { // zwaar stenen paneel dat schurend opzij schuift
    const lp = new Lowpass(0.06);
    return makeSound(1.3, (t) => {
      const stutter = 0.6 + 0.4 * Math.abs(Math.sin(t * 37));
      return lp.next(noise()) * 4 * stutter * Math.min(1, t * 8) * (1 - t / 1.3);
    });
  },
  ammo: () => makeSound(0.16, (t) => { // twee metalen klikjes
    const t2 = t > 0.07 ? t - 0.07 : t;
    return noise() * decay(t2, 90) + (Math.sin(t * 2400 * 2 * Math.PI) > 0 ? 0.5 : -0.5) * decay(t2, 60);
  }),
  health: () => makeSound(0.3, (t) => Math.sin(2 * Math.PI * (400 * t + 800 * t * t)) * Math.sin((t / 0.3) * Math.PI)),
  treasure: () => makeSound(0.45, (t) => (Math.sin(t * 1320 * 2 * Math.PI) + Math.sin(t * 1980 * 2 * Math.PI) * 0.6) * decay(t, 8)),
  weapon: () => makeSound(0.4, (t) => noise() * decay(t, 60) + Math.sin(2 * Math.PI * (300 * t + 500 * t * t)) * decay(t, 6)),

  // --- de speler ---
  hurt: () => grunt(120),
  die: () => groan(170, 1.2),

  // --- vijanden (stemmen zonder woorden) ---
  alert_soldier: () => bark(135, 0.32),
  alert_officer: () => bark(175, 0.26),
  alert_heavy: () => bark(90, 0.45),
  alert_boss: () => bark(65, 0.9),
  pain_soldier: () => grunt(150),
  pain_officer: () => grunt(190),
  pain_heavy: () => grunt(95),
  pain_boss: () => grunt(70),
  die_soldier: () => groan(160, 0.6),
  die_officer: () => groan(200, 0.5),
  die_heavy: () => groan(100, 0.9),
  die_boss: () => groan(75, 1.6),
  die_drone: () => { // kortsluiting en een dalende piep
    let phase = 0;
    return makeSound(0.5, (t) => {
      phase += (900 * decay(t, 5) + 80) / RATE;
      return ((phase % 1 < 0.5 ? 0.5 : -0.5) + noise() * (Math.random() < 0.3 ? 1 : 0)) * (1 - t / 0.5);
    });
  },
  enemyShot: () => {
    let phase = 0;
    return makeSound(0.2, (t) => { phase += (200 + 900 * decay(t, 15)) / RATE; return Math.sin(phase * 2 * Math.PI) * decay(t, 10); });
  },
  melee: () => gunshot(0.2, 60, 25, 60, 0.1),
};

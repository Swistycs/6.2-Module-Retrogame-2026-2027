// Duitse kreten voor de bewakers, uitgerekend met een eigen mini-spraaksynthesizer.
// Geen opnames: een woord is een rijtje klanken (fonemen) en elke klank is een recept.
//
// Hoe maak je een klank?
//   - Klinkers (a, e, i, o, u): een zoemtoon (de stembanden) door drie formanten.
//     Formanten zijn de frequenties waarop je mond meetrilt; F1 en F2 bepalen
//     of je "a" of "i" hoort.
//   - Sisklanken (s, sch, ch, f): ruis door één filter. De frequentie van dat
//     filter bepaalt welke klank het is (s is hoog, ach-ch is laag).
//   - Ploffers (t, k, p, d, b, g): eerst heel even stil (mond dicht), dan een
//     korte ruisstoot (mond gaat open).
//   - h: ruis door de formanten van de volgende klinker (hijgen).
//   - R: Duitse keel-r, een stemklank die snel aan en uit gaat (trillen).
//
// Tussen twee klanken schuiven alle waarden geleidelijk naar elkaar toe, anders
// klinkt het als losse piepjes in plaats van een woord.

// F = formanten [F1, F2, F3] in Hz
// v = stem (0..1), asp = adem door de formanten, n = sisruis, nf = [frequentie, breedte] van de sisruis
// d = duur in seconden
const PHONEMES = {
  a: { F: [760, 1250, 2550], v: 1, d: 0.1 },
  e: { F: [420, 1950, 2600], v: 1, d: 0.09 },
  i: { F: [300, 2250, 2950], v: 1, d: 0.08 },
  o: { F: [460, 820, 2500], v: 1, d: 0.1 },
  u: { F: [320, 780, 2250], v: 1, d: 0.09 },
  ö: { F: [430, 1500, 2400], v: 1, d: 0.09 },
  '@': { F: [520, 1450, 2500], v: 0.9, d: 0.06 }, // doffe e, zoals in "hilfe"
  l: { F: [360, 1150, 2600], v: 0.4, d: 0.06 },
  m: { F: [270, 1000, 2200], v: 0.22, d: 0.07 },
  n: { F: [270, 1600, 2600], v: 0.22, d: 0.06 },
  N: { F: [270, 2000, 2600], v: 0.22, d: 0.07 }, // ng
  R: { F: [520, 1300, 2400], v: 0.6, n: 0.2, nf: [900, 700], d: 0.06, trill: true },
  j: { F: [280, 2200, 3000], v: 0.7, d: 0.05 },
  h: { v: 0, asp: 0.9, d: 0.06 },
  x: { v: 0, n: 0.5, nf: [1300, 500], d: 0.09 },  // ch zoals in "ach"
  C: { v: 0, n: 0.3, nf: [3200, 900], d: 0.09 },  // ch zoals in "ich"
  s: { v: 0, n: 0.3, nf: [4300, 1200], d: 0.09 },
  S: { v: 0, n: 0.45, nf: [2400, 1000], d: 0.1 }, // sch
  f: { v: 0, n: 0.15, nf: [1800, 3000], d: 0.08 },
  _: { v: 0, d: 0.05 },                            // stilte
};
// ploffers: [stilte, ruisstoot]. Stemhebbende (d, b, g) zoemen zacht tijdens de stilte.
const PLOSIVES = {
  t: [{ v: 0, d: 0.035 }, { v: 0, n: 0.45, nf: [3800, 2000], d: 0.025 }],
  k: [{ v: 0, d: 0.04 }, { v: 0, n: 0.5, nf: [1700, 900], d: 0.035 }],
  p: [{ v: 0, d: 0.035 }, { v: 0, n: 0.8, nf: [900, 1500], d: 0.02 }],
  d: [{ v: 0.15, F: [250, 1600, 2600], d: 0.03 }, { v: 0.3, n: 0.5, nf: [3200, 2000], d: 0.015 }],
  b: [{ v: 0.15, F: [250, 900, 2200], d: 0.03 }, { v: 0.3, n: 0.4, nf: [800, 1500], d: 0.012 }],
  g: [{ v: 0.15, F: [250, 1700, 2400], d: 0.03 }, { v: 0.3, n: 0.5, nf: [1700, 900], d: 0.02 }],
};

// "h a: l t" -> lijst klanken met een begintijd. Een ':' achter een klank maakt hem lang.
function parseWord(text, speed) {
  const segs = [];
  let time = 0;
  for (const token of text.split(' ')) {
    const long = token.endsWith(':');
    const name = long ? token.slice(0, -1) : token;
    const parts = PLOSIVES[name] || [PHONEMES[name]];
    if (!parts[0]) throw new Error('onbekende klank: ' + name);
    for (const p of parts) {
      const d = (p.d * (long ? 2 : 1)) / speed;
      segs.push({ ...p, start: time, d });
      time += d;
    }
  }
  // klanken zonder eigen formanten (h, ploffers) nemen die van de volgende klinker over
  for (let i = segs.length - 1; i >= 0; i--) {
    if (!segs[i].F) segs[i].F = (segs[i + 1] && segs[i + 1].F) || PHONEMES['@'].F;
  }
  return { segs, dur: time };
}

// Spreek een woord uit. pitch = grondtoon in Hz (laag = zware vent),
// fall = hoeveel de toon zakt (een kreet begint hoog), speed = tempo.
function say(text, pitch, { speed = 1, fall = 0.4, rough = 0.12 } = {}) {
  const { segs, dur } = parseWord(text, speed);
  const total = dur + 0.06; // een klein staartje voor de galm
  const f1 = new Formant(), f2 = new Formant(), f3 = new Formant(), fric = new Formant();
  const glottis = new Lowpass(0.5);
  // huidige waarden; die schuiven richting de waarden van de huidige klank
  const cur = { F: [...segs[0].F], v: 0, asp: 0, n: 0, nf: 2000 };
  let phase = 0, seg = 0, prev = 0;

  return makeSound(total, (t) => {
    while (seg < segs.length - 1 && t >= segs[seg + 1].start) seg++;
    const s = t < dur ? segs[seg] : { F: cur.F, v: 0, d: 1 };

    const slide = 0.006;  // formanten schuiven traag (vloeiend praten)
    const fade = 0.012;   // volume schuift sneller (klanken blijven duidelijk)
    for (let k = 0; k < 3; k++) cur.F[k] += (s.F[k] - cur.F[k]) * slide;
    cur.v += ((s.v || 0) - cur.v) * fade;
    cur.asp += ((s.asp || 0) - cur.asp) * fade;
    cur.n += ((s.n || 0) - cur.n) * fade * 2;
    if (s.nf) cur.nf += (s.nf[0] - cur.nf) * 0.05;

    // stembanden: zaagtand op een toon die in de loop van de kreet zakt
    const f0 = pitch * (1 + fall * 0.5 - fall * (t / total)) * (1 + noise() * 0.015);
    phase += f0 / RATE;
    let voiced = glottis.next((phase % 1) * 2 - 1) * cur.v;
    // klanken met een lage eerste formant (u, m, n) klinken anders veel te hard
    voiced *= Math.pow(cur.F[0] / 700, 0.8);
    if (s.trill) voiced *= Math.sin(2 * Math.PI * 28 * t) > 0 ? 1 : 0.3;
    // schreeuwen klinkt rauw: wat ruis bij de stem
    const raw = voiced + noise() * (cur.asp + cur.v * rough);
    // hoge tonen wat versterken (zoals je mond doet), anders klinkt alles als "oe"
    const src = raw - 0.9 * prev;
    prev = raw;

    const tract = f1.next(src, cur.F[0] * 1.08, 90) + f2.next(src, cur.F[1], 120) * 0.7 + f3.next(src, cur.F[2], 170) * 0.35;
    const hiss = fric.next(noise(), cur.nf, s.nf ? s.nf[1] : 1500) * cur.n * 0.6;
    return softClip((tract + hiss) * 1.5);
  });
}

// Alle kreten. Elk type heeft een eigen stem; per gebeurtenis een paar varianten
// (audio.js kiest er willekeurig één), zodat niet elke bewaker hetzelfde roept.
const SHOUTS = {
  soldier: { pitch: 125, speed: 1.1, alert: ['h a: l t', 'a l a: R m', 'd a: _ i s t e: @'] },
  officer: { pitch: 165, speed: 1.25, alert: ['h a: l t', 's o f o: R t', 'S t o p'] },
  general: { pitch: 108, speed: 0.95, alert: ['f o i @ R', 'S n e l', 'a N g R i f'] },
  heavy: { pitch: 88, speed: 0.9, alert: ['d u:', 'j e t s t', 'l o: s'] },
  boss: { pitch: 66, speed: 0.75, alert: ['a i n d R i N l i N'] },
};
const PAIN_WORDS = ['a: u', 'a x', 'u f'];
const DEATH_WORDS = ['n a: a: i n', 'h i l f @:', 'a x _ n a i n'];

for (const type in SHOUTS) {
  const v = SHOUTS[type];
  v.alert.forEach((w, i) => {
    SOUND_RECIPES[`alert_${type}_${i}`] = () => say(w, v.pitch, { speed: v.speed });
  });
  if (type === 'boss') continue; // de baas heeft geen pijnkreet en een eigen laatste woord
  PAIN_WORDS.forEach((w, i) => {
    SOUND_RECIPES[`pain_${type}_${i}`] = () => say(w, v.pitch * 1.15, { speed: v.speed * 1.4, fall: 0.6 });
  });
  DEATH_WORDS.forEach((w, i) => {
    SOUND_RECIPES[`die_${type}_${i}`] = () => say(w, v.pitch * 1.1, { speed: v.speed * 0.8, fall: 0.9, rough: 0.2 });
  });
}
SOUND_RECIPES.die_boss_0 = () => say('u n m ö: g l i C', SHOUTS.boss.pitch, { speed: 0.6, fall: 0.8, rough: 0.2 });

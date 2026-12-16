// Sprites (vijanden, spullen, kogels) als pixel-art in tekst.
// Elke regel is één rij van 16 pixels, elk teken één pixel. '.' is doorzichtig.
// Het palet zegt welke kleur bij welk teken hoort. Zo kun je sprites zelf aanpassen!

function makeSprite(name, rows, palette) {
  if (rows.length !== SPR) console.error(`Sprite ${name}: ${rows.length} rijen in plaats van ${SPR}`);
  const tex = new Uint32Array(SPR * SPR); // 0 betekent doorzichtig
  rows.forEach((row, y) => {
    if (row.length !== SPR) console.error(`Sprite ${name}, rij ${y}: ${row.length} tekens in plaats van ${SPR}`);
    for (let x = 0; x < SPR; x++) {
      const ch = row[x];
      if (ch === '.' || ch === undefined) continue;
      const color = palette[ch];
      if (!color) { console.error(`Sprite ${name}: geen kleur voor '${ch}'`); continue; }
      tex[y * SPR + x] = rgb(...color);
    }
  });
  return tex;
}

// Kopie van een sprite waarin een paar rijen anders zijn (bijv. de benen bij lopen)
function changeRows(rows, changes) {
  return rows.map((row, i) => changes[i] ?? row);
}

// Sterfanimatie: maak een sprite "in elkaar zakkend".
// amount 0..1: hoe ver hij al is ingezakt. Rijen worden naar onderen samengedrukt
// en een deel van de pixels wordt bloedrood.
function collapse(tex, amount, seed) {
  const out = new Uint32Array(SPR * SPR);
  const height = 1 - amount * 0.7; // hoe hoog de sprite nog is
  const blood = rgb(150, 10, 12);
  for (let y = 0; y < SPR; y++) {
    const srcY = Math.floor(SPR - 1 - (SPR - 1 - y) / height); // welke rij van het origineel hier komt
    if (srcY < 0) continue;
    for (let x = 0; x < SPR; x++) {
      const c = tex[srcY * SPR + x];
      if (!c) continue;
      out[y * SPR + x] = hash(x, y, seed) < amount * 0.5 ? blood : c;
    }
  }
  return out;
}

const EMPTY_ROW = '................';
const blank = (n) => Array(n).fill(EMPTY_ROW);

// ---------- Bewakers: mensen in dienst van het bedrijf achter het station ----------
// Allemaal dezelfde letters; het palet bepaalt de kleuren (uniform, pet, huid).
//   c/C pet of helm   s/S huid (S = schaduw)   e ogen   m mond/baard
//   u/U uniform       t riem    a/A vest/jas    y goud
//   g/G wapen         w mondingsvuur            k laarzen   R bloed
const GUARD_PAL = {
  c: [62, 72, 40], C: [105, 120, 66], s: [205, 155, 115], S: [158, 108, 78], e: [30, 22, 22], m: [110, 62, 50],
  u: [86, 98, 56], U: [58, 66, 36], t: [44, 32, 22], a: [45, 48, 55], A: [92, 96, 108], y: [222, 182, 50],
  g: [30, 30, 34], G: [92, 94, 104], w: [255, 232, 160], W: [255, 255, 236], k: [26, 22, 20], R: [130, 10, 12],
};
// officier: donker uniform, witte pet met zwarte band, gouden knopen
const OFFICER_PAL = {
  ...GUARD_PAL,
  c: [24, 24, 30], C: [226, 226, 232], s: [150, 102, 70], S: [112, 74, 50],
  u: [52, 58, 74], U: [36, 40, 52],
};
// zware bewaker: legergroene helm, zwart kogelvrij vest
const HEAVY_PAL = {
  ...GUARD_PAL,
  c: [52, 58, 42], C: [96, 106, 76], u: [50, 54, 40], U: [34, 36, 26],
};
// generaal von Stahl (eindbaas): kaal hoofd, lange zwarte jas met goud
const BOSS_PAL = {
  ...GUARD_PAL,
  c: [196, 146, 110], C: [228, 182, 142], s: [196, 146, 110], S: [150, 104, 76],
  a: [28, 28, 34], A: [78, 80, 94], u: [28, 28, 34], U: [18, 18, 22], g: [60, 20, 20], G: [150, 40, 40],
};

// bewaker met pet en wapen schuin voor zich
const GUARD_WALK = [
  '......cccc......',
  '.....cCCCCc.....',
  '....cccccccc....',
  '.....ssssss.....',
  '.....seSSes.....',
  '.....ssSSss.....',
  '......smms......',
  '...UuuUSSUuuU...',
  '..uuUuUuuUuUuu..',
  '..uuUuGGGGGGGGg.',
  '..ss.uttyttttu..',
  '.....uuu.uuu....',
  '.....uUu.uUu....',
  '.....uuu.uuu....',
  '.....kkk.kkk....',
  '....kkAk.kkAk...',
];
const GUARD_LEGS = {
  11: '....uuu...uuu...',
  12: '....uUu...uUu...',
  13: '....uuu...uuu...',
  14: '....kkk...kkk...',
  15: '...kkAk...kkAk..',
};
// pijn: ogen dichtgeknepen, mond open
const GUARD_PAIN = {
  4: '.....SeSSeS.....',
  6: '.....smmmms.....',
};
// schieten: fel mondingsvuur voor de loop
const GUARD_FIRE = {
  8: '..uuUuwWWwuUuu..',
  9: '..uuUwWWWWwuUu..',
  10: '..ss.uwWWwu.ss..',
};
const GUARD_AIM = { // wapen recht op jou gericht
  8: '..uuUuuGGuuUuu..',
  9: '..uuUuGwwGuuUu..',
  10: '..ss.uGGGGu.ss..',
};
const GUARD_DEAD = [
  ...blank(12),
  '....cc..........',
  '..ccssuuuuuu.kk.',
  '.RseSsuUuUuuukk.',
  'RRRRRuuuuuuGGgRR',
];
// officier: zelfde lijf, maar een pet met klep en gouden knopen
const OFFICER_ROWS = changeRows(GUARD_WALK, {
  0: '......CCCC......',
  1: '....CCCCCCCC....',
  2: '....ccyyyycc....',
  8: '..uuUuuyuuuUuu..',
  9: '..uuUuuyuuuUuGg.',
  10: '..ss.uttttttsG..',
});

// zware bewaker: helm, baard, vest en een groot wapen met twee handen
const HEAVY_WALK = [
  '.....cccccc.....',
  '....cCCCCCCc....',
  '....cccccccc....',
  '....cssssssc....',
  '.....seSSes.....',
  '.....smmmms.....',
  '......mmmm......',
  '.aaaaaaaaaaaaaa.',
  'aAAaaaayyaaaaAAa',
  'aAaGGGGGGGGGGgga',
  'ssaGgggggggggGGs',
  '.a.GGGGGGGGGGGG.',
  '...uuuuuuuuuu...',
  '...uUUu..uUUu...',
  '...uuuu..uuuu...',
  '..kkAkk..kkAkk..',
];
const HEAVY_LEGS = {
  13: '..uUUu....uUUu..',
  14: '..uuuu....uuuu..',
  15: '.kkAkk....kkAkk.',
};
const HEAVY_PAIN = {
  4: '.....SeSSeS.....',
  6: '.....mmRRmm.....',
};
const HEAVY_FIRE = {
  8: 'aAAaaaayyaaaawWa',
  9: 'aAaGggggggggwWWW',
  10: 'ssaGGGGGGGGGGwWs',
};
const HEAVY_AIM = {
  9: 'aAaGgggggggggGwa',
  10: 'ssaGGGGGGGGGGGws',
};
const HEAVY_DEAD = [
  ...blank(12),
  '...cccc.........',
  '..csesaaAAaa.kk.',
  '.RsmmsaaAAaauukR',
  'RRRRaaaaaaGGGGRR',
];

// Generaal: lange grijze jas, pet met goud, rode kraagspiegels, medailles en een pistool
//   r rood (kraag en broekstreep)
const GENERAL_PAL = {
  ...GUARD_PAL,
  c: [30, 30, 36], C: [122, 126, 132], s: [214, 168, 132], S: [164, 118, 90],
  u: [112, 116, 120], U: [74, 78, 84], r: [176, 30, 30], k: [16, 14, 14],
};
const GENERAL_WALK = [
  '......CCCC......',
  '....CCCCCCCC....',
  '....ccyyyycc....',
  '.....ssssss.....',
  '.....seSSes.....',
  '.....ssSSss.....',
  '......smms......',
  '..yuuurSSruuuy..',
  '..uuUyyuyuuUuu..',
  '..uuUrryuuuUuGg.',
  '..ss.uttyttusG..',
  '.....uuuyuuu....',
  '.....uUuuuUu....',
  '.....uru.uru....',
  '.....kkk.kkk....',
  '....kkAk.kkAk...',
];
const GENERAL_LEGS = {
  13: '....uru...uru...',
  14: '....kkk...kkk...',
  15: '...kkAk...kkAk..',
};
const GENERAL_AIM = {
  8: '..uuUyyGGuuUuu..',
  9: '..uuUrGwwGuuUu..',
  10: '..ss.uGGGGu.ss..',
};
const GENERAL_DEAD = [
  ...blank(12),
  '...CCcc.........',
  '..CcssuuyUuuu.kk',
  '.RseSsuUrrUuuukk',
  'RRRRRuuuuuuuGgRR',
];

// Maakt alle frames voor één soort soldaat
// pain en fire zijn optioneel: zonder die rijen krijg je het loop- of richtframe
function soldierArt(name, walk, legs, aim, dead, pal, pain, fire) {
  const aimRows = changeRows(walk, aim);
  return {
    walk: [makeSprite(name, walk, pal), makeSprite(name + '2', changeRows(walk, legs), pal)],
    attack: makeSprite(name + 'Aim', aimRows, pal),
    fire: makeSprite(name + 'Fire', fire ? changeRows(aimRows, fire) : aimRows, pal),
    pain: makeSprite(name + 'Pain', pain ? changeRows(walk, pain) : walk, pal),
    dead: makeSprite(name + 'Dead', dead, pal),
  };
}

// ---------- Kogels en spullen ----------
const PLASMA_PAL = { c: [0, 230, 255], C: [0, 120, 200], w: [255, 255, 255] };
const ITEM_PAL = {
  w: [230, 230, 230], W: [170, 170, 180], R: [220, 30, 30], r: [140, 15, 20], g: [90, 90, 100],
  k: [60, 65, 80], K: [130, 140, 160], c: [0, 230, 255], C: [0, 140, 200], y: [255, 210, 40],
  Y: [180, 140, 20], G: [40, 160, 60], b: [30, 30, 35], v: [57, 255, 136],
  n: [140, 80, 25], N: [200, 120, 40],
};

const SPRITES = {
  officer: soldierArt('officer', OFFICER_ROWS, GUARD_LEGS, GUARD_AIM, GUARD_DEAD, OFFICER_PAL, GUARD_PAIN, GUARD_FIRE),
  soldier: soldierArt('soldier', GUARD_WALK, GUARD_LEGS, GUARD_AIM, GUARD_DEAD, GUARD_PAL, GUARD_PAIN, GUARD_FIRE),
  heavy: soldierArt('heavy', HEAVY_WALK, HEAVY_LEGS, HEAVY_AIM, HEAVY_DEAD, HEAVY_PAL, HEAVY_PAIN, HEAVY_FIRE),
  general: soldierArt('general', GENERAL_WALK, GENERAL_LEGS, GENERAL_AIM, GENERAL_DEAD, GENERAL_PAL, GUARD_PAIN, GUARD_FIRE),
  // de baas: vorm van de zware bewaker, maar kaal, met een litteken en gouden schouderstukken
  boss: soldierArt('boss', changeRows(HEAVY_WALK, {
    0: '................',
    1: '.....cCCCCc.....',
    2: '....cCCcccRc....',
    7: 'yyaaaaaaaaaaaayy',
    12: '...aaaaaaaaaa...',
  }), HEAVY_LEGS, HEAVY_AIM, HEAVY_DEAD, BOSS_PAL, HEAVY_PAIN, HEAVY_FIRE),

  // (de sterfanimaties worden hieronder toegevoegd)

  plasma: makeSprite('plasma', [
    ...blank(5),
    '......CCCC......',
    '.....CccccC.....',
    '....CccwwccC....',
    '....CcwwwwcC....',
    '....CcwwwwcC....',
    '....CccwwccC....',
    '.....CccccC.....',
    '......CCCC......',
    ...blank(3),
  ], PLASMA_PAL),

  medkit: makeSprite('medkit', [
    ...blank(6),
    '.....gggggg.....',
    '.....g....g.....',
    '..wwwwwwwwwwww..',
    '..wwwwwRRwwwww..',
    '..wwwRRRRRRwww..',
    '..wwwRRRRRRwww..',
    '..wwwwwRRwwwww..',
    '..wwwwwRRwwwww..',
    '..wwwwwwwwwwww..',
    '..WWWWWWWWWWWW..',
  ], ITEM_PAL),

  ammo: makeSprite('ammo', [
    ...blank(7),
    '......kkkk......',
    '.....kKKKKk.....',
    '.....kcccck.....',
    '.....kcCCck.....',
    '.....kcccck.....',
    '.....kcCCck.....',
    '.....kcccck.....',
    '.....kyyyyk.....',
    '.....kkkkkk.....',
  ], ITEM_PAL),

  key: makeSprite('key', [
    ...blank(9),
    '...rrrrrrrrrr...',
    '...rRRRRRRRRr...',
    '...rRwwwRRyRr...',
    '...rRwwwRRRRr...',
    '...rRRRRRRRRr...',
    '...rkkkkkkkkr...',
    '...rrrrrrrrrr...',
  ], ITEM_PAL),

  chip: makeSprite('chip', [
    ...blank(9),
    '....y.y.y.y.....',
    '...YYYYYYYYY....',
    '...YkkkkkkkY....',
    '...YkGGGGGkY....',
    '...YkkkkkkkY....',
    '...YYYYYYYYY....',
    '....y.y.y.y.....',
  ], ITEM_PAL),

  rifle: makeSprite('rifle', [
    ...blank(11),
    '..........kk....',
    '.kkkkkkkkkkkkkk.',
    '.KKKKKvvvKKKKKk.',
    '.kkkkkkkk.bb....',
    '..........bb....',
  ], ITEM_PAL),

  rotor: makeSprite('rotor', [
    ...blank(9),
    '..kkkkkkkk......',
    '..KKKKKKKKkkkk..',
    '..kkkkkkkkKyyKk.',
    '..KKKKKKKKkkkkk.',
    '..kkkkkkkk.bb.k.',
    '...........bb...',
    '................',
  ], ITEM_PAL),

  // ---------- decoratie ----------
  lamp: makeSprite('lamp', [
    '.......kk.......',
    '.......kk.......',
    '.......kk.......',
    '.....KKKKKK.....',
    '....KkkkkkkK....',
    '...kYYYYYYYYk...',
    '..kyyyyyyyyyyk..',
    '..kkkkkkkkkkkk..',
    '...wwwwwwwwww...',
    '....y.y..y.y....',
    '...y..y..y..y...',
    ...blank(5),
  ], ITEM_PAL),

  barrel: makeSprite('barrel', [
    ...blank(4),
    '....kkkkkkkk....',
    '...kGGGGGGGGk...',
    '...kGvGGGGvGk...',
    '...kkkkkkkkkk...',
    '...kGGyyyyGGk...',
    '...kGGybbyGGk...',
    '...kGGyyyyGGk...',
    '...kkkkkkkkkk...',
    '...kGGGGGGGGk...',
    '...kGvGGGGvGk...',
    '...kGGGGGGGGk...',
    '....kkkkkkkk....',
  ], ITEM_PAL),

  plant: makeSprite('plant', [
    '.......v........',
    '....v..Gv..v....',
    '.....vGGvGv.....',
    '..vG..GvGG..Gv..',
    '...GvGGvGGvGG...',
    '.v..GGvGGGvG..v.',
    '..GvGGGvGvGGvG..',
    '...GGvGGGGGvG...',
    '....GGGnnGGG....',
    '.......nn.......',
    '.....kkkkkk.....',
    '....kWWWWWWk....',
    '....kWwwwwWk....',
    '.....kWWWWk.....',
    '.....kWWWWk.....',
    '......kkkk......',
  ], ITEM_PAL),

  crate: makeSprite('crate', [
    ...blank(3),
    '..kkkkkkkkkkkk..',
    '..kNNNNNNNNNNk..',
    '..kNnnnnnnnnNk..',
    '..kNnNnnnnNnNk..',
    '..kNnnNnnNnnNk..',
    '..kNnnnNNnnnNk..',
    '..kNnnnNNnnnNk..',
    '..kNnnNnnNnnNk..',
    '..kNnNnnnnNnNk..',
    '..kNnnnnnnnnNk..',
    '..kNNNNNNNNNNk..',
    '..kkkkkkkkkkkk..',
    ...blank(1),
  ], ITEM_PAL),

  life: makeSprite('life', [
    ...blank(8),
    '....CC...CC.....',
    '...CccC.CccC....',
    '...CcwccCcccC...',
    '...CccccccccC...',
    '....CccccccC....',
    '.....CccccC.....',
    '......CccC......',
    '.......CC.......',
  ], ITEM_PAL),
};

// Sterfanimatie per vijand: twee tussenframes tussen "pijn" en "dood op de grond"
for (const type of ['officer', 'soldier', 'heavy', 'general', 'boss']) {
  const art = SPRITES[type];
  art.dying = [collapse(art.attack, 0.35, 40), collapse(art.walk[0], 0.75, 41)];
}

// ------------------------------------------------------------------
// Afwerking: alle sprites 2x zo scherp maken en meer diepte geven.
// ------------------------------------------------------------------

// Scale2x: verdubbelt een sprite naar 32x32. Elke pixel wordt 4 pixels.
// Waar de buren een schuine rand vormen, nemen we de kleur van de buur over,
// zodat diagonale lijnen glad worden in plaats van grote trappetjes.
function scale2x(tex, size) {
  const out = new Uint32Array(size * size * 4);
  const at = (x, y) => (x < 0 || y < 0 || x >= size || y >= size ? 0 : tex[y * size + x]);
  const o = size * 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1);
      const tl = C === A && C !== D && A !== B ? A : P;
      const tr = A === B && A !== C && B !== D ? B : P;
      const bl = D === C && D !== B && C !== A ? C : P;
      const br = B === D && B !== A && D !== C ? D : P;
      out[(y * 2) * o + x * 2] = tl;
      out[(y * 2) * o + x * 2 + 1] = tr;
      out[(y * 2 + 1) * o + x * 2] = bl;
      out[(y * 2 + 1) * o + x * 2 + 1] = br;
    }
  }
  return out;
}

// Licht van boven, schaduw van onderen en een donkere omlijning
function addDepth(tex, size) {
  const out = new Uint32Array(tex);
  const at = (x, y) => (x < 0 || y < 0 || x >= size || y >= size ? 0 : tex[y * size + x]);
  const outline = rgb(8, 8, 12);
  const scale = (c, f) => rgb((c & 255) * f, ((c >> 8) & 255) * f, ((c >> 16) & 255) * f);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const c = at(x, y);
      if (!c) {
        // lege pixel naast een gevulde pixel wordt omlijning
        if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) out[y * size + x] = outline;
        continue;
      }
      if (!at(x, y - 1) || !at(x - 1, y)) out[y * size + x] = scale(c, 1.3);       // rand naar het licht
      else if (!at(x, y + 1) || !at(x + 1, y)) out[y * size + x] = scale(c, 0.65); // rand in de schaduw
    }
  }
  return out;
}

// Pas de afwerking toe op elke sprite (ook die in lijstjes zoals de loopframes)
function finishSprite(tex) {
  return addDepth(scale2x(tex, SPR), SPR_OUT);
}
function finishAll(obj) {
  for (const key in obj) {
    const v = obj[key];
    if (v instanceof Uint32Array) obj[key] = finishSprite(v);
    else if (typeof v === 'object') finishAll(v);
  }
}
finishAll(SPRITES);

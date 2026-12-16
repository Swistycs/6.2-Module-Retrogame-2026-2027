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

// ---------- Huurlingen: soldaten van het bedrijf achter het station ----------
// Alle drie gebruiken dezelfde letters; het palet bepaalt de kleuren.
//   h/H helm   v/V vizier   w vizier fel (schiet)   a/A pantser   y streep
//   b pak      g/G wapen    l lampje   k laarzen   R bloed
const SOLDIER_PAL = {
  h: [55, 62, 78], H: [110, 120, 140], v: [255, 50, 40], V: [140, 20, 20], w: [255, 230, 200],
  a: [78, 88, 108], A: [130, 140, 162], y: [220, 180, 40], b: [38, 42, 52],
  g: [28, 28, 34], G: [88, 92, 104], l: [0, 229, 255], k: [22, 22, 26], R: [130, 10, 12],
};
// officier: donkerrood pantser met goud en een geel vizier
const OFFICER_PAL = {
  ...SOLDIER_PAL,
  h: [70, 20, 24], H: [150, 50, 55], v: [255, 210, 40], V: [150, 110, 10],
  a: [110, 30, 36], A: [175, 70, 75], y: [255, 215, 60],
};
// heavy: olijfgroen zwaar pantser met oranje strepen
const HEAVY_PAL = {
  ...SOLDIER_PAL,
  h: [55, 62, 40], H: [105, 115, 75], a: [70, 80, 50], A: [120, 132, 85], y: [240, 120, 20],
};

// commandant (eindbaas): zwart pantser met chroom, rood vizier en gouden strepen
const BOSS_PAL = {
  ...SOLDIER_PAL,
  h: [28, 28, 34], H: [150, 155, 170], v: [255, 30, 30], V: [120, 0, 0], w: [255, 255, 255],
  a: [36, 36, 44], A: [120, 124, 140], y: [255, 200, 40], b: [20, 20, 24],
  g: [60, 20, 20], G: [150, 40, 40], l: [255, 60, 30],
};

const SOLDIER_WALK = [
  '.....hhhhhh.....',
  '....hHHHHHHh....',
  '....hvvvvvvh....',
  '....hVvvvvVh....',
  '.....hhhhhh.....',
  '...aaabbbbaaa...',
  '..aAAaaaaaaAAa..',
  '..aAayyaaaaaAa..',
  '..bAaaaGGGGGGGgl',
  '..b.aaagggggg.g.',
  '..b.bbbbbbbb....',
  '....bbb..bbb....',
  '....aAa..aAa....',
  '....bbb..bbb....',
  '....bbb..bbb....',
  '...kkkk..kkkk...',
];
const SOLDIER_LEGS = {
  11: '...bbb....bbb...',
  12: '...aAa....aAa...',
  13: '...bbb....bbb...',
  14: '...bbb....bbb...',
  15: '..kkkk....kkkk..',
};
const SOLDIER_AIM = { // wapen recht op jou gericht, vizier licht op
  2: '....hwwwwwwh....',
  7: '..aAaaaGGaaaAa..',
  8: '..bAaaGwwGaaAb..',
  9: '..b.aaaGGaaa.b..',
};
const SOLDIER_DEAD = [
  ...blank(13),
  '..hhvvh..bbbbg..',
  '.RhHhhaaAaaabbk.',
  'RRRRaaaAaabbkkRR',
];

const HEAVY_WALK = [
  '....hhhhhhhh....',
  '...hHHHHHHHHh...',
  '...hvvvvvvvvh...',
  '...hVvvvvvvVh...',
  '..aahhhhhhhhaa..',
  '.aAAAaaaaaaAAAa.',
  'aAAAaaaaaaaaAAAa',
  'aAaaayyaaaaaaaAa',
  'aAaGGGGGGGGGGgga',
  'aaaGgggggggggGla',
  '.a.GGGGGGGGGGGl.',
  '...bbbbbbbbbb...',
  '...aAAa..aAAa...',
  '...bbbb..bbbb...',
  '...bbbb..bbbb...',
  '..kkkkk..kkkkk..',
];
const HEAVY_LEGS = {
  12: '..aAAa....aAAa..',
  13: '..bbbb....bbbb..',
  14: '..bbbb....bbbb..',
  15: '.kkkkk....kkkkk.',
};
const HEAVY_AIM = {
  2: '...hwwwwwwwwh...',
  9: 'aaaGgggggggggGwa',
  10: '.a.GGGGGGGGGGGw.',
};
const HEAVY_DEAD = [
  ...blank(13),
  '...hhvvh..GGGG..',
  '.RahHhaaAAaabbk.',
  'RRRaaaAAAaabbkRR',
];

// Bewakingsdrone: zweeft, met twee rotors en één rood oog
//   K rotorblad   k omlijning   a/A romp   v/V oog   w oog fel (schiet)   y lampje   g/G antenne
const DRONE_PAL = { ...SOLDIER_PAL, K: [150, 160, 180] };
const DRONE_FLY = [
  '................',
  '..kk........kk..',
  '.KKKK......KKKK.',
  '..kk..kkkk..kk..',
  '...k.kAAAAk.k...',
  '....kAaaaaAk....',
  '...kAaVvvVaAk...',
  '...kAavVVvaAk...',
  '...kAaVvvVaAk...',
  '....kAaaaaAk....',
  '.....kAyyAk.....',
  '......kGGk......',
  '.......gg.......',
  ...blank(3),
];
const DRONE_SPIN = { // rotors in een andere stand: zo lijken ze te draaien
  1: '.k..k......k..k.',
  2: '..KK........KK..',
};
const DRONE_AIM = {
  6: '...kAawwwwaAk...',
  7: '...kAawwwwaAk...',
  8: '...kAawwwwaAk...',
};
const DRONE_DEAD = [
  ...blank(12),
  '....kkAAAAkk....',
  '..KkAaVvvVaAkK..',
  '.ykAaaaaaaaaAky.',
  '..kkkkkkkkkkkk..',
];

// Maakt alle frames voor één soort soldaat
function soldierArt(name, walk, legs, aim, dead, pal) {
  return {
    walk: [makeSprite(name, walk, pal), makeSprite(name + '2', changeRows(walk, legs), pal)],
    attack: makeSprite(name + 'Aim', changeRows(walk, aim), pal),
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
  officer: soldierArt('officer', SOLDIER_WALK, SOLDIER_LEGS, SOLDIER_AIM, SOLDIER_DEAD, OFFICER_PAL),
  soldier: soldierArt('soldier', SOLDIER_WALK, SOLDIER_LEGS, SOLDIER_AIM, SOLDIER_DEAD, SOLDIER_PAL),
  heavy: soldierArt('heavy', HEAVY_WALK, HEAVY_LEGS, HEAVY_AIM, HEAVY_DEAD, HEAVY_PAL),
  drone: soldierArt('drone', DRONE_FLY, DRONE_SPIN, DRONE_AIM, DRONE_DEAD, DRONE_PAL),
  // de baas gebruikt de vorm van de heavy, maar met eigen kleuren en schouderstukken
  boss: soldierArt('boss', changeRows(HEAVY_WALK, {
    4: '.yaahhhhhhhhaay.',
    5: 'yAAAAaaaaaaAAAAy',
  }), HEAVY_LEGS, HEAVY_AIM, HEAVY_DEAD, BOSS_PAL),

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
for (const type of ['officer', 'soldier', 'heavy', 'boss', 'drone']) {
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

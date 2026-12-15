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

// ---------- Crawler: mutant die over de grond kruipt ----------
const CRAWLER_PAL = {
  g: [40, 80, 35], G: [85, 140, 60], L: [150, 200, 105], r: [255, 40, 40],
  w: [235, 230, 210], m: [70, 10, 15], k: [200, 190, 160], R: [130, 10, 12],
};
const CRAWLER_WALK = [
  ...blank(6),
  '.....gggggg.....',
  '...ggGGGGGGgg...',
  '..gGLGGGGGGLGg..',
  '..gGrrGGGGrrGg..',
  '.gGGGGGGGGGGGGg.',
  '.gGGwmwmwmwmGGg.',
  '.gGGmmmmmmmmGGg.',
  '..gGGwmwmwmwGg..',
  '.k.gg.gg.gg.gg.k',
  'k..k..k..k..k..k',
];
const CRAWLER_ATTACK = [
  ...blank(3),
  '.....gggggg.....',
  '...ggGGGGGGgg...',
  '..gGLGGGGGGLGg..',
  '..gGrrGGGGrrGg..',
  '.gGGwwwwwwwwGGg.',
  '.gGmmmmmmmmmmGg.',
  '.gGmmmmRRmmmmGg.',
  '.gGmmmmmmmmmmGg.',
  '.gGGwwwwwwwwGGg.',
  '..gGGGGGGGGGGg..',
  '..gGGGGGGGGGGg..',
  '.k.gg.gg.gg.gg.k',
  'k..k..k..k..k..k',
];
const CRAWLER_DEAD = [
  ...blank(13),
  '...gG.....Rr....',
  '..gGGLgGRwRGg.k.',
  '.RRRRRRRRRRRRRR.',
];

// ---------- Gunner: gemuteerd bemanningslid met een blaster ----------
const GUNNER_PAL = {
  S: [80, 115, 55], s: [130, 170, 85], e: [255, 230, 0], r: [255, 40, 40], m: [60, 10, 10],
  o: [205, 105, 30], O: [140, 65, 20], b: [40, 40, 50], k: [70, 75, 90], K: [140, 150, 170],
  c: [0, 230, 255], w: [255, 255, 255], R: [130, 10, 12],
};
const GUNNER_WALK = [
  '.....SSSSSS.....',
  '....SssssssS....',
  '....SsessesS....',
  '....SssmmssS....',
  '.....SsmmsS.....',
  '......SssS......',
  '...oooooooooo...',
  '..ooOooooooOoo..',
  '..soOooooooOokKK',
  '..s.OooooooO.kc.',
  '..s.ooooooooo...',
  '....oOo..oOo....',
  '....ooo..ooo....',
  '....ooo..ooo....',
  '....OOO..OOO....',
  '...bbbb..bbbb...',
];
const GUNNER_DEAD = [
  ...blank(13),
  '......SsS.......',
  '..RSsesSooooOkR.',
  'RRRbbooooooOObRR',
];

// ---------- Brute: grote, trage mutant die drie plasmaballen tegelijk schiet ----------
const BRUTE_PAL = {
  p: [100, 45, 120], P: [155, 80, 175], L: [205, 140, 215], r: [255, 70, 0], y: [215, 215, 60],
  w: [235, 230, 210], m: [60, 10, 20], b: [45, 20, 55], R: [130, 10, 12],
};
const BRUTE_WALK = [
  '....pppppppp....',
  '...pPPPPPPPPp...',
  '..pPPrPPPPrPPp..',
  '..pPPPPPPPPPPp..',
  '..pPPwmwmwmwPp..',
  '...pPPPPPPPPp...',
  '.ppppPPPPPPpppp.',
  'pPPPPPyPPPPPPPPp',
  'pPPpPPPPPPyPpPPp',
  'pPPppPPPPPPppPPp',
  'pLLp.pPPPPp.pLLp',
  'pLLp.pPPPPp.pLLp',
  '.pp..pPPPPp..pp.',
  '.....pPp.pPp....',
  '.....pPp.pPp....',
  '....bbbb.bbbb...',
];
const BRUTE_DEAD = [
  ...blank(13),
  '....pPPp...PPp..',
  '.RpPPLPPpPPLPpR.',
  'RRRRRbbRRRbbRRRR',
];

// ---------- Kogels en spullen ----------
const PLASMA_PAL = { c: [0, 230, 255], C: [0, 120, 200], w: [255, 255, 255] };
const ITEM_PAL = {
  w: [230, 230, 230], W: [170, 170, 180], R: [220, 30, 30], r: [140, 15, 20], g: [90, 90, 100],
  k: [60, 65, 80], K: [130, 140, 160], c: [0, 230, 255], C: [0, 140, 200], y: [255, 210, 40],
  Y: [180, 140, 20], G: [40, 160, 60], b: [30, 30, 35], v: [57, 255, 136],
};

const SPRITES = {
  crawler: {
    walk: [
      makeSprite('crawler', CRAWLER_WALK, CRAWLER_PAL),
      makeSprite('crawler2', changeRows(CRAWLER_WALK, {
        14: '..kgg.gg.gg.ggk.',
        15: '.k..k..k..k..k..',
      }), CRAWLER_PAL),
    ],
    attack: makeSprite('crawlerAttack', CRAWLER_ATTACK, CRAWLER_PAL),
    dead: makeSprite('crawlerDead', CRAWLER_DEAD, CRAWLER_PAL),
  },

  gunner: {
    walk: [
      makeSprite('gunner', GUNNER_WALK, GUNNER_PAL),
      makeSprite('gunner2', changeRows(GUNNER_WALK, {
        12: '...ooo....ooo...',
        13: '...ooo....ooo...',
        14: '...OOO....OOO...',
        15: '..bbbb....bbbb..',
      }), GUNNER_PAL),
    ],
    attack: makeSprite('gunnerAttack', changeRows(GUNNER_WALK, {
      2: '....SsrssrsS....',
      7: '..ooOooooooOoocw',
      8: '..soOooooooOokcw',
      9: '..s.OooooooO.kcc',
    }), GUNNER_PAL),
    dead: makeSprite('gunnerDead', GUNNER_DEAD, GUNNER_PAL),
  },

  brute: {
    walk: [
      makeSprite('brute', BRUTE_WALK, BRUTE_PAL),
      makeSprite('brute2', changeRows(BRUTE_WALK, {
        13: '....pPp...pPp...',
        14: '....pPp...pPp...',
        15: '...bbbb...bbbb..',
      }), BRUTE_PAL),
    ],
    attack: makeSprite('bruteAttack', changeRows(BRUTE_WALK, {
      2: '..pPPyPPPPyPPp..',
      4: '..pPPmmmmmmmPp..',
      5: '...pPwwwwwwPp...',
    }), BRUTE_PAL),
    dead: makeSprite('bruteDead', BRUTE_DEAD, BRUTE_PAL),
  },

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
for (const type of ['crawler', 'gunner', 'brute']) {
  const art = SPRITES[type];
  art.dying = [collapse(art.attack, 0.35, 40), collapse(art.walk[0], 0.75, 41)];
}

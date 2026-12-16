// Pixel-art van de wapens in je hand, en het mondingsvuur.
// Werkt net als sprites.js: elk teken is één pixel, '.' is doorzichtig.
// Rijen mogen korter zijn; de rest wordt aangevuld met doorzichtige pixels.

// Maakt van de tekst een klein canvas dat we met drawImage vergroot kunnen tekenen
function makeArt(name, rows, palette) {
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const img = g.createImageData(w, h);
  const px = new Uint32Array(img.data.buffer);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      if (!palette[ch]) { console.error(`${name}: geen kleur voor '${ch}'`); continue; }
      px[y * w + x] = rgb(...palette[ch]);
    }
  });
  g.putImageData(img, 0, 0);
  return { canvas: c, w, h };
}

const GUN_PAL = {
  k: [16, 18, 26],    // omlijning
  d: [46, 52, 68],    // donker metaal
  m: [78, 88, 112],   // metaal
  l: [128, 140, 168], // licht metaal
  h: [205, 215, 235], // glans
  c: [0, 229, 255],   // energie
  C: [0, 110, 150],
  v: [57, 255, 136],  // groene energie
  V: [20, 130, 70],
  s: [199, 154, 124], // huid
  S: [150, 105, 80],
  u: [52, 66, 58],    // mouw van het pak
  U: [30, 40, 34],
};

const WEAPON_ART = {
  // Laserpistool (32 breed): loop in het midden, hand eromheen
  pistol: makeArt('pistol', [
    '..............kkkk',
    '.............kddddk',
    '.............kdkkdk',
    '.............kmddmk',
    '.............kmlldk',
    '.............kmlhdk',
    '.............kmlhdk',
    '............kkmlhdkk',
    '............kdmlhddk',
    '............kdmlhcdk',
    '............kdmlhCdk',
    '............kdmlhcdk',
    '...........kkdmlhddkk',
    '...........kddmmmmddk',
    '...........kdddddddddk',
    '..........kssskdddddsk',
    '.........ksssssddddsssk',
    '........ksssssSdddddsssk',
    '.......kssSssssdddddSsssk',
    '......kssssSsssdddddsSsssk',
    '.....kuussssssSsssssssssuuk',
    '....kuuuussssssssssssssuuuuk',
    '...kUuuuuuussssssssssuuuuuuUk',
    '..kUUuuuuuuuuuuuuuuuuuuuuuuUUk',
    '.kUUUuuuuuuuuuuuuuuuuuuuuuuUUUk',
    'kUUUUuuuuuuuuuuuuuuuuuuuuuuUUUUk',
  ], GUN_PAL),

  // Plasmageweer: breder, met groene energiecellen, twee handen
  rifle: makeArt('rifle', [
    '............kkkkkkkk',
    '...........kddddddddk',
    '...........kdkkkkkkdk',
    '...........kdmmmmmmdk',
    '...........kmllhhllmk',
    '...........kmllhhllmk',
    '..........kkkkkkkkkkkk',
    '..........kdddvvvvdddk',
    '..........kdmmmmmmmmdk',
    '..........kdmlllhhlmdk',
    '..........kdmlllhhlmdk',
    '..........kkkkkkkkkkkk',
    '.........kddvddddddvddk',
    '.........kdmmmmmmmmmmdk',
    '........kddmlllhhlllmddk',
    '......kssskmlllhhlllmksssk',
    '.....ksssssdmmmvvmmmdsssssk',
    '....kssSsssdddVvvVddddsssSssk',
    '...kssssSssdddddddddddssSssssk',
    '..kuussssssdddddddddddssssssuuk',
    '.kuuuuussssddddddddddsssssuuuuuk',
    'kUuuuuuuuuuuuuuuuuuuuuuuuuuuuuUk',
    'kUUuuuuuuuuuuuuuuuuuuuuuuuuuuUUk',
  ], GUN_PAL),

  // Mes: kling recht omhoog, hand eromheen (geen munitie nodig)
  knife: makeArt('knife', [
    '...............kk',
    '..............khk',
    '..............khlk',
    '..............khlk',
    '..............khlk',
    '..............khlk',
    '..............khlk',
    '..............khlmk',
    '..............khlmk',
    '..............khlmk',
    '.............kkkkkkk',
    '.............kdmmmdk',
    '.............kkkkkkk',
    '..............kdddk',
    '............ksskddksk',
    '...........ksssskdksssk',
    '..........kssSsssdsssSsk',
    '.........kssssSssssssSssk',
    '........kuusssssssssssssuuk',
    '.......kuuuusssssssssssuuuuk',
    '......kUuuuuuusssssssuuuuuuUk',
    '.....kUUuuuuuuuuuuuuuuuuuuuUUk',
  ], GUN_PAL),

  // Rotorkanon: drie lopen die draaien, oranje waarschuwingsstreep
  rotor: makeArt('rotor', [
    '...........kkk.kkk.kkk',
    '...........kmk.kmk.kmk',
    '...........klk.klk.klk',
    '...........klk.klk.klk',
    '...........klk.klk.klk',
    '..........kkkkkkkkkkkkk',
    '..........kdhdddhdddhdk',
    '..........kkkkkkkkkkkkk',
    '...........kmk.kmk.kmk',
    '...........klk.klk.klk',
    '...........klk.klk.klk',
    '.........kkkkkkkkkkkkkkk',
    '.........kddmmmmmmmmmddk',
    '.........kdmllhhhhllmmdk',
    '........kddoOoOoOoOoOddk',
    '......kssskmlllhhlllmksssk',
    '.....ksssssdmmmmmmmmdsssssk',
    '....kssSsssddddddddddddsssSssk',
    '...kssssSssdddddddddddssSssssk',
    '..kuussssssdddddddddddssssssuuk',
    '.kuuuuussssddddddddddsssssuuuuuk',
    'kUuuuuuuuuuuuuuuuuuuuuuuuuuuuuUk',
    'kUUuuuuuuuuuuuuuuuuuuuuuuuuuuUUk',
  ], { ...GUN_PAL, o: [240, 120, 20], O: [30, 30, 30] }),
};

// Mondingsvuur (16 breed), getekend boven de loop als je schiet
const FLASH_ART = {
  pistol: makeArt('flash', [
    '.......yy',
    '..y...yWWy...y',
    '...yy.yWWy.yy',
    '....yyWWWWyy',
    '.yyyWWWwwWWWyyy',
    '...yWWwwwwWWy',
    '.yyyWWWwwWWWyyy',
    '....yyWWWWyy',
    '...yy..yy..yy',
  ], { y: [255, 190, 40], W: [255, 240, 150], w: [255, 255, 255] }),

  rifle: makeArt('flashRifle', [
    '.......gg',
    '..g...gWWg...g',
    '...gg.gWWg.gg',
    '....ggWWWWgg',
    '.gggWWWwwWWWggg',
    '...gWWwwwwWWg',
    '.gggWWWwwWWWggg',
    '....ggWWWWgg',
    '...gg..gg..gg',
  ], { g: [57, 255, 136], W: [190, 255, 210], w: [255, 255, 255] }),
};
FLASH_ART.rotor = FLASH_ART.pistol; // zelfde gele flits, maar heel snel achter elkaar

// Kleine plaatjes van de wapens voor het vakje rechts in de HUD
const ICON_PAL = { ...GUN_PAL, o: [240, 120, 20], O: [30, 30, 30] };
const WEAPON_ICONS = {
  knife: makeArt('iconKnife', [
    '..........kkkkkkkkkkkkk',
    'kkkkkkkkkkhhhhhhhhhhllk',
    'kdmmmmdkkklllllllllkk',
    'kkkkkkkk.kkkkkkkkkk',
  ], ICON_PAL),
  pistol: makeArt('iconPistol', [
    '.kkkkkkkkkkkkkkk',
    'kmllllllllllllmk',
    'kddddddddcddddk',
    '.kkkkkkdddkkkk',
    '.....kdddk',
    '.....kdddk',
    '....kdddk',
    '....kkkk',
  ], ICON_PAL),
  rifle: makeArt('iconRifle', [
    '..kkkkkkkkkkkkkkkkkkkk',
    'kkmllllllllllllllllmk',
    'kdddvvvddddvvvddddddk',
    'kkkkkkddddkkkkkkdddk',
    '......kddk.....kddk',
    '......kkkk.....kddk',
    '...............kkk',
  ], ICON_PAL),
  rotor: makeArt('iconRotor', [
    'kkkkkkkkkkkkkkkkkkkkkkk',
    'klllllllllllllllkdddddk',
    'kkkkkkkkkkkkkkkkkoOoOok',
    'klllllllllllllllkdddddk',
    'kkkkkkkkkkkkkkkkkkkkddk',
    '..................kddk',
    '..................kkkk',
  ], ICON_PAL),
};

// Alle muur-textures worden met code gemaakt: geen plaatjes nodig.
// Een texture is een Uint32Array van TEX x TEX pixels; elke pixel is één getal met A, B, G, R.

function rgb(r, g, b) {
  r = clamp(r, 0, 255) | 0;
  g = clamp(g, 0, 255) | 0;
  b = clamp(b, 0, 255) | 0;
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

// Vaste "willekeurige" waarde per pixel, zodat een texture er elke keer hetzelfde uitziet
function hash(x, y, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + seed * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function makeTexture(pixelFn) {
  const tex = new Uint32Array(TEX * TEX);
  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      const [r, g, b] = pixelFn(x, y);
      tex[y * TEX + x] = rgb(r, g, b);
    }
  }
  return tex;
}

const shadeColor = ([r, g, b], f) => [r * f, g * f, b * f];

// Metalen wandpanelen van 32x32 met schuine randen, klinknagels, krassen en vuil onderaan
function metalPixel(x, y) {
  const px = x % 32, py = y % 32;
  const panel = Math.floor(x / 32) + Math.floor(y / 32) * 2;
  let v = 80 + hash(x, y, 1) * 14            // fijne ruis
        + (hash(x, 0, 2) - 0.5) * 10         // verticale strepen
        - (y / TEX) * 18;                    // vuiler naar beneden

  if (hash(x >> 1, y, 3) > 0.985) v += 35;   // krasjes

  if (px === 0 || py === 0) v = 135;         // lichte rand boven/links
  else if (px === 1 || py === 1) v = 108;
  else if (px === 31 || py === 31) v = 34;   // donkere rand onder/rechts
  else if (px === 30 || py === 30) v = 52;

  // klinknagels in de hoeken
  for (const [rx, ry] of [[4, 4], [27, 4], [4, 27], [27, 27]]) {
    if (px === rx && py === ry) v = 175;
    else if ((px === rx + 1 && py === ry + 1)) v = 45;
    else if ((px === rx + 1 && py === ry) || (px === rx && py === ry + 1)) v = 125;
  }

  // op sommige panelen een klein typeplaatje
  if (hash(panel, 0, 4) > 0.6 && px >= 10 && px <= 21 && py >= 12 && py <= 17) {
    if (px === 10 || px === 21 || py === 12 || py === 17) return [60, 62, 70];
    return (px + py) % 3 === 0 ? [150, 140, 90] : [120, 112, 70];
  }
  return [v, v + 4, v + 14];
}

const TEXTURES = {
  // 1: metaal
  1: makeTexture(metalPixel),

  // 2: metaal met waarschuwingsstrepen onderaan
  2: makeTexture((x, y) => {
    if (y < 42) return metalPixel(x, y);
    if (y === 42 || y === 63) return [25, 25, 28];
    if (y === 43) return [120, 120, 125];
    const worn = hash(x, y, 5) > 0.9;
    const n = hash(x, y, 6) * 25;
    if (((x + y) >> 3) & 1) return worn ? [70, 60, 30] : [215 + n, 168 + n, 22];
    return [26 + n, 26 + n, 28 + n];
  }),

  // 3: computerwand met scherm, knoppen en rooster
  3: makeTexture((x, y) => {
    // scherm met groene tekstregels
    if (x >= 6 && x <= 57 && y >= 6 && y <= 30) {
      if (x === 6 || x === 57 || y === 6 || y === 30) return [20, 22, 26];
      const line = (y - 9) % 4 === 0 && y < 29;
      const lineLen = 12 + hash(0, y, 7) * 36;
      if (line && x - 9 < lineLen && hash(x >> 1, y, 8) > 0.25) return [70, 255, 130];
      const scan = y % 2 ? 0.8 : 1;
      return [6, (30 + hash(x, y, 9) * 14) * scan, 16];
    }
    // rij knoppen
    if (y >= 36 && y <= 41 && x >= 6 && x <= 57) {
      const bx = (x - 6) % 7;
      if (bx >= 5) return [30, 32, 38];
      const c = Math.floor(hash(Math.floor((x - 6) / 7), 0, 10) * 4);
      const col = [[230, 50, 50], [60, 220, 80], [240, 200, 40], [60, 140, 255]][c];
      return y === 36 ? shadeColor(col, 1.2) : y === 41 ? shadeColor(col, 0.5) : col;
    }
    // ventilatierooster onderaan
    if (y >= 48 && y <= 57 && x >= 10 && x <= 53) {
      return y % 3 === 0 ? [20, 20, 24] : [95, 100, 112];
    }
    return metalPixel(x, y);
  }),

  // 4: metaal met bloedspatten en druppels
  4: makeTexture((x, y) => {
    const blobs = [[16, 14, 9], [44, 24, 7], [28, 42, 6], [52, 48, 4]];
    let blood = 0;
    for (const [bx, by, r] of blobs) {
      const d = Math.hypot(x - bx, y - by) + hash(x, y, 11) * 3;
      if (d < r) blood = Math.max(blood, 1 - d / r / 2);
      // druppels naar beneden
      if (Math.abs(x - bx) < r * 0.6 && y > by && hash(x, 0, 12) < 0.3 && y < by + r + hash(x, 1, 13) * 26) {
        blood = Math.max(blood, 0.6);
      }
    }
    // spetters
    if (hash(x, y, 14) > 0.993) blood = 0.8;
    if (blood) return [90 + blood * 90 + hash(x, y, 15) * 20, 6, 8];
    return metalPixel(x, y);
  }),

  // 5: uitgang (lift naar het volgende deck): groen paneel met een pijl omlaag
  5: makeTexture((x, y) => {
    if (x >= 12 && x <= 51 && y >= 8 && y <= 55) {
      if (x === 12 || x === 51 || y === 8 || y === 55) return [60, 200, 90];
      if (x === 13 || x === 50 || y === 9 || y === 54) return [30, 110, 50];
      const dx = Math.abs(x - 31.5);
      const shaft = y >= 16 && y <= 34 && dx < 5;
      const tip = y > 34 && y <= 48 && dx < 49 - y;
      if (shaft || tip) return y % 2 ? [90, 255, 130] : [70, 230, 110];
      return [6, 34 + hash(x, y, 16) * 14 + (y % 2 ? 0 : 6), 14];
    }
    return metalPixel(x, y);
  }),

  // 6: ventilatierooster
  6: makeTexture((x, y) => {
    if (x >= 8 && x <= 55 && y >= 10 && y <= 53) {
      if (x === 8 || y === 10) return [30, 32, 38];
      if (x === 55 || y === 53) return [130, 136, 150];
      const r = (y - 11) % 5;
      if (r === 0) return [140, 146, 160];
      if (r === 1) return [100, 106, 120];
      if (r === 2) return [70, 75, 88];
      return [10 + hash(x, y, 17) * 8, 10, 12]; // donker gat
    }
    return metalPixel(x, y);
  }),

  // 7: leidingen
  7: makeTexture((x, y) => {
    const pipes = [[4, 14, [190, 110, 60]], [20, 27, [140, 150, 165]], [34, 51, [120, 128, 140]], [55, 60, [190, 110, 60]]];
    for (const [x0, x1, col] of pipes) {
      if (x >= x0 && x <= x1) {
        const t = (x - x0) / (x1 - x0);
        let f = 0.35 + Math.sin(t * Math.PI) * 0.75 - (t > 0.6 ? (t - 0.6) * 0.6 : 0);
        if (y % 22 < 3) f *= 0.55; // beugels
        if (y % 22 === 3) f *= 1.3;
        return shadeColor(col, f + hash(x, y, 18) * 0.08);
      }
    }
    return [28 + hash(x, y, 19) * 10, 30, 36];
  }),

  // 8: raam met uitzicht op de ruimte en een planeet
  8: makeTexture((x, y) => {
    if (x >= 8 && x <= 55 && y >= 8 && y <= 45) {
      if (x === 8 || y === 8) return [40, 42, 50];
      if (x === 55 || y === 45) return [150, 155, 170];
      if (x === 31 || x === 32) return [55, 58, 68]; // stijl in het midden
      const d = Math.hypot(x - 46, y - 52);
      if (d < 26) {
        const light = clamp(1 - (x - 30) / 40 + (y - 30) / 60, 0.2, 1);
        const band = Math.sin(y * 0.9 + x * 0.1) > 0.6 ? 0.8 : 1;
        return [70 * light * band, 110 * light * band, 190 * light];
      }
      if (hash(x, y, 20) > 0.975) return [255, 255, 255];
      if (hash(x, y, 21) > 0.99) return [150, 170, 255];
      return [2, 2, 8 + y * 0.2];
    }
    if (y >= 50 && y <= 56 && x >= 8 && x <= 55) {
      return ((x + y) >> 2) & 1 ? [200, 160, 25] : [25, 25, 28];
    }
    return metalPixel(x, y);
  }),

  // 9: schuifdeur
  9: makeTexture((x, y) => doorPixel(x, y, [72, 82, 104], [20, 35, 70], [210, 170, 30])),

  // 10: rode deur (alleen open met de rode sleutelkaart)
  10: makeTexture((x, y) => doorPixel(x, y, [96, 70, 78], [130, 12, 18], [200, 30, 30])),
};

// 12: ingelijste poster van HELIX, het bedrijf achter het station (eigen logo: een dubbele spiraal)
TEXTURES[12] = makeTexture((x, y) => {
  if (x < 12 || x > 51 || y < 6 || y > 55) return metalPixel(x, y);
  // lijst: licht aan de bovenkant, donker aan de onderkant
  if (x <= 13 || y <= 7) return [210, 170, 70];
  if (x >= 50 || y >= 54) return [110, 80, 30];
  // de poster zelf: donkerrood met een lichtere rand
  if (x === 14 || x === 49 || y === 8 || y === 53) return [60, 8, 12];
  // logo: twee sinusgolven die om elkaar heen draaien, met dwarsstreepjes ertussen
  const cy = y - 10;
  if (cy >= 0 && cy <= 30) {
    const a = 32 + Math.sin(cy * 0.3) * 9;
    const b = 32 - Math.sin(cy * 0.3) * 9;
    if (Math.abs(x - a) < 1.6) return [250, 245, 235];
    if (Math.abs(x - b) < 1.6) return [200, 205, 215];
    if (cy % 4 === 0 && x > Math.min(a, b) && x < Math.max(a, b)) return [150, 40, 45];
  }
  // naam eronder als een witte balk met "letters" (gaatjes)
  if (y >= 44 && y <= 48 && x >= 20 && x <= 43) return (x - 20) % 5 === 4 ? [120, 15, 20] : [240, 235, 225];
  return [150 + hash(x, y, 40) * 20, 18, 24];
});

// 13: rij kluisjes (bemanningsverblijven): smalle deurtjes met ventilatiesleuven en een handvat
TEXTURES[13] = makeTexture((x, y) => {
  const lx = x % 16;                            // elk kluisje is 16 pixels breed
  const kast = Math.floor(x / 16);
  const base = [[70, 88, 110], [64, 82, 104], [76, 92, 112], [60, 78, 100]][kast];
  if (y < 3 || y > 60) return [30, 32, 38];      // plint en bovenrand
  if (lx === 0) return [24, 26, 32];             // naad tussen de kluisjes
  if (lx === 1) return shadeColor(base, 1.35);   // lichte rand links
  if (lx === 15) return shadeColor(base, 0.6);   // schaduw rechts
  if (y >= 8 && y <= 20 && lx >= 4 && lx <= 11 && y % 3 === 0) return [20, 22, 28]; // sleuven
  if (y >= 30 && y <= 36 && lx >= 11 && lx <= 12) return [200, 200, 210];          // handvat
  if (y >= 44 && y <= 47 && lx >= 5 && lx <= 10) return [210, 190, 120];           // naamplaatje
  return shadeColor(base, 0.92 + hash(x, y, 50) * 0.16);
});

// 11: geheim paneel ziet er precies uit als een gewone metalen muur
TEXTURES[11] = TEXTURES[1];

// Vloer: stalen platen met een anti-slip ruitpatroon
TEXTURES.floor = makeTexture((x, y) => {
  const px = x % 32, py = y % 32;
  if (px === 0 || py === 0) return [22, 23, 28];   // naad tussen de platen
  if (px === 1 || py === 1) return [70, 72, 80];
  const n = hash(x, y, 30) * 10 - (hash(x >> 3, y >> 3, 31) > 0.8 ? 12 : 0); // ruis en vlekken
  const tread = ((px + py) % 8 === 0 || (px - py + 32) % 8 === 0) && px > 3 && py > 3 && px < 29 && py < 29;
  const v = tread ? 82 + n : 52 + n;
  return [v, v + 1, v + 5];
});

// Plafond: donkere panelen met in het midden van elke tegel een lamp
TEXTURES.ceiling = makeTexture((x, y) => {
  const px = x % 32, py = y % 32;
  if (px === 0 || py === 0) return [10, 10, 14];
  if (x >= 22 && x <= 41 && y >= 26 && y <= 37) {   // lamp
    if (x === 22 || x === 41 || y === 26 || y === 37) return [60, 62, 70];
    return [225, 230, 210];
  }
  const glow = Math.max(0, 1 - Math.hypot(x - 31.5, y - 31.5) / 26) * 30; // licht rond de lamp
  const v = 30 + hash(x, y, 32) * 6 + glow;
  return [v, v, v + 6];
});

function doorPixel(x, y, base, window, stripe) {
  const n = hash(x, y, 22) * 12;
  if (y >= 56) return ((x + y) >> 2) & 1 ? stripe : [25, 25, 28];
  if (x <= 1 || x >= 62) return [36, 40, 52];
  if (x === 2) return shadeColor(base, 1.5);
  if (x === 61) return shadeColor(base, 0.5);
  // raampje
  if (x >= 20 && x <= 43 && y >= 10 && y <= 24) {
    if (x === 20 || y === 10) return [25, 25, 30];
    if (x === 43 || y === 24) return shadeColor(base, 1.5);
    return shadeColor(window, 0.8 + hash(x, y, 23) * 0.4 + (x - y > 5 && x - y < 9 ? 0.6 : 0));
  }
  // horizontale ribbels
  if (y % 12 === 0) return shadeColor(base, 0.6);
  if (y % 12 === 1) return shadeColor(base, 1.35);
  // handgreep
  if (x >= 50 && x <= 53 && y >= 30 && y <= 44) return x === 50 ? [170, 175, 185] : [90, 95, 105];
  return [base[0] + n, base[1] + n, base[2] + n];
}

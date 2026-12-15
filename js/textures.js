// Alle muur-textures worden met code gemaakt: geen plaatjes nodig.
// Een texture is een Uint32Array van 32x32 pixels; elke pixel is één getal met A, B, G, R.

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

// Metalen wandpanelen met klinknagels
function metalPixel(x, y) {
  const n = hash(x, y, 1) * 18;
  let v = 82 + n;
  const px = x % 16, py = y % 16;
  if (px === 0 || py === 0) v = 45;
  else if (px === 15 || py === 15) v = 118;
  else if ((px === 2 || px === 13) && (py === 2 || py === 13)) v = 150;
  return [v, v + 4, v + 14];
}

const TEXTURES = {
  // 1: metaal
  1: makeTexture(metalPixel),

  // 2: waarschuwingsstrepen
  2: makeTexture((x, y) => {
    if (y < 20) return metalPixel(x, y);
    if (y === 20) return [30, 30, 30];
    const n = hash(x, y, 2) * 25;
    return ((x + y) >> 2) & 1 ? [215 + n, 170 + n, 25] : [28 + n, 28 + n, 28 + n];
  }),

  // 3: computerwand
  3: makeTexture((x, y) => {
    if (x >= 4 && x <= 27 && y >= 5 && y <= 16) {
      const line = y % 3 === 0 && hash(x >> 2, y, 3) > 0.4;
      return line ? [60, 230, 120] : [8, 35 + hash(x, y, 4) * 15, 20];
    }
    if (y >= 21 && y <= 23 && x % 4 !== 0) {
      const c = Math.floor(hash(x >> 2, 0, 5) * 3);
      return [[230, 50, 50], [60, 220, 80], [240, 200, 40]][c];
    }
    return metalPixel(x, y);
  }),

  // 4: metaal met bloed
  4: makeTexture((x, y) => {
    const blobs = [[8, 7, 5], [22, 12, 4], [14, 21, 3]];
    let blood = false;
    for (const [bx, by, r] of blobs) {
      const d = Math.hypot(x - bx, y - by) + hash(x, y, 6) * 2;
      if (d < r) blood = true;
      // druppels naar beneden
      if (x >= bx - 2 && x <= bx + 2 && y > by && hash(x, 0, 7) < 0.35 && y < by + 4 + hash(x, 1, 8) * 14) blood = true;
    }
    if (blood) {
      const n = hash(x, y, 9);
      return [110 + n * 70, 8, 10];
    }
    return metalPixel(x, y);
  }),

  // 5: uitgang (lift naar het volgende deck): groen paneel met een pijl omhoog
  5: makeTexture((x, y) => {
    if (x >= 6 && x <= 25 && y >= 5 && y <= 26) {
      if (x === 6 || x === 25 || y === 5 || y === 26) return [60, 200, 90];
      const dx = Math.abs(x - 15.5);
      const tip = y >= 9 && y <= 16 && dx < y - 8.5;   // driehoek
      const shaft = y > 16 && y <= 22 && dx < 2.5;      // steel
      if (tip || shaft) return [90, 255, 130];
      return [8, 40 + hash(x, y, 11) * 15, 18];
    }
    return metalPixel(x, y);
  }),

  // 10: rode deur (alleen open met de rode sleutelkaart)
  10: makeTexture((x, y) => {
    const n = hash(x, y, 12) * 12;
    if (y >= 28) return ((x + y) >> 1) & 1 ? [200, 30, 30] : [25, 25, 25];
    if (x === 0 || x === 31) return [60, 30, 35];
    if (x >= 10 && x <= 21 && y >= 6 && y <= 12) return [120 + n * 3, 10, 15];
    if (y >= 16 && y <= 19) return [170 + n, 25, 30];
    if (y % 8 === 0) return [70, 50, 58];
    return [92 + n, 72 + n, 80 + n];
  }),

  // 9: schuifdeur
  9: makeTexture((x, y) => {
    const n = hash(x, y, 10) * 12;
    if (y >= 28) return ((x + y) >> 1) & 1 ? [210, 170, 30] : [25, 25, 25];
    if (x === 0 || x === 31) return [40, 45, 60];
    if (x >= 10 && x <= 21 && y >= 6 && y <= 12) return [20 + n, 35 + n, 70 + n];
    if (y % 8 === 0) return [50, 58, 78];
    return [72 + n, 82 + n, 104 + n];
  }),
};

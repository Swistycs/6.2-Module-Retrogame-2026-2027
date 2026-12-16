// De raycaster: tekent het 3D-beeld.
// Voor elke kolom pixels op het scherm schieten we één "straal" de kaart in (DDA-algoritme).
// Hoe verder de muur, hoe korter we de kolom tekenen. Zo ontstaat diepte.
// Daarna tekenen we de sprites (vijanden, spullen), van ver naar dichtbij.

const Raycaster = {
  image: null,      // ImageData van het 3D-beeld
  buf: null,        // dezelfde pixels als Uint32Array (sneller schrijven)
  zBuffer: null,    // afstand tot de muur per kolom: sprites áchter een muur tekenen we niet

  init(ctx) {
    this.image = ctx.createImageData(W, VIEW_H);
    this.buf = new Uint32Array(this.image.data.buffer);
    this.zBuffer = new Float32Array(W);
  },

  // light = kleurfilter { r, g, b } voor de sfeer van een deck (mag weggelaten worden)
  render(ctx, player, level, sprites = [], light = null) {
    // 1. plafond en vloer
    this.drawFloorAndCeiling(player);

    // 2. muren, kolom voor kolom
    for (let x = 0; x < W; x++) {
      const cameraX = (2 * x) / W - 1; // -1 links, 0 midden, +1 rechts
      const rayX = player.dirX + player.planeX * cameraX;
      const rayY = player.dirY + player.planeY * cameraX;

      const hit = this.castRay(player.x, player.y, rayX, rayY, level);
      this.zBuffer[x] = hit.dist;
      this.drawColumn(x, hit);
    }

    // 3. sprites
    this.drawSprites(player, sprites);

    // 4. sfeerlicht: elke pixel vermenigvuldigen met de kleur van het licht
    if (light) this.applyLight(light);

    ctx.putImageData(this.image, 0, 0);
  },

  applyLight({ r, g, b }) {
    const buf = this.buf;
    for (let i = 0; i < buf.length; i++) {
      const c = buf[i];
      const R = Math.min(255, (c & 255) * r);
      const G = Math.min(255, ((c >> 8) & 255) * g);
      const B = Math.min(255, ((c >> 16) & 255) * b);
      buf[i] = ((255 << 24) | (B << 16) | (G << 8) | R) >>> 0;
    }
  },

  // Vloer en plafond, rij voor rij ("floor casting").
  // Elke rij onder de horizon is een stuk vloer op een vaste afstand: hoe lager op het scherm, hoe dichterbij.
  // We rekenen uit welk punt van de vloer de linkerkant van die rij laat zien,
  // en lopen dan in gelijke stapjes naar rechts. Het plafond is hetzelfde, gespiegeld.
  drawFloorAndCeiling(player) {
    const buf = this.buf;
    const floor = TEXTURES.floor, ceil = TEXTURES.ceiling;
    const half = VIEW_H / 2;

    // stralen helemaal links (-1) en helemaal rechts (+1) van het beeld
    const leftX = player.dirX - player.planeX, leftY = player.dirY - player.planeY;
    const rightX = player.dirX + player.planeX, rightY = player.dirY + player.planeY;

    for (let y = half + 1; y < VIEW_H; y++) {
      const rowDist = half / (y - half); // afstand tot het stuk vloer in deze rij
      let fx = player.x + rowDist * leftX;
      let fy = player.y + rowDist * leftY;
      const stepX = (rowDist * (rightX - leftX)) / W;
      const stepY = (rowDist * (rightY - leftY)) / W;
      const shade = clamp(1.25 - rowDist / 8, 0.1, 1);
      const ceilY = VIEW_H - y - 1; // gespiegelde rij voor het plafond

      for (let x = 0; x < W; x++) {
        const tx = (TEX * (fx - Math.floor(fx))) & (TEX - 1);
        const ty = (TEX * (fy - Math.floor(fy))) & (TEX - 1);
        fx += stepX;
        fy += stepY;
        buf[y * W + x] = this.shadePixel(floor[ty * TEX + tx], shade);
        buf[ceilY * W + x] = this.shadePixel(ceil[ty * TEX + tx], shade);
      }
    }
    // de rijen precies rond de horizon zijn te ver weg om iets te zien
    buf.fill(rgb(0, 0, 0), (half - 1) * W, (half + 1) * W);
  },

  shadePixel(c, shade) {
    const r = (c & 255) * shade;
    const g = ((c >> 8) & 255) * shade;
    const b = ((c >> 16) & 255) * shade;
    return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  },

  // Volgt één straal door de kaart tot hij een muur raakt
  castRay(px, py, rayX, rayY, level) {
    let mapX = Math.floor(px);
    let mapY = Math.floor(py);

    // afstand die de straal aflegt om één hele tegel in x- of y-richting te passeren
    const deltaX = Math.abs(1 / rayX);
    const deltaY = Math.abs(1 / rayY);

    const stepX = rayX < 0 ? -1 : 1;
    const stepY = rayY < 0 ? -1 : 1;
    let sideX = rayX < 0 ? (px - mapX) * deltaX : (mapX + 1 - px) * deltaX;
    let sideY = rayY < 0 ? (py - mapY) * deltaY : (mapY + 1 - py) * deltaY;

    for (let i = 0; i < 64; i++) {
      let side;
      if (sideX < sideY) {
        sideX += deltaX;
        mapX += stepX;
        side = 0; // verticale gridlijn geraakt
      } else {
        sideY += deltaY;
        mapY += stepY;
        side = 1; // horizontale gridlijn geraakt
      }

      const tile = level.tile(mapX, mapY);
      if (tile === 0) continue;

      if (isDoorTile(tile)) {
        const hit = this.hitDoor(level.door(mapX, mapY), tile, px, py, rayX, rayY);
        if (hit) return hit;
        continue; // straal gaat door het open stuk van de deur
      }

      // gewone muur
      const dist = side === 0 ? sideX - deltaX : sideY - deltaY;
      let wallX = side === 0 ? py + dist * rayY : px + dist * rayX;
      wallX -= Math.floor(wallX);
      let texX = Math.floor(wallX * TEX);
      if ((side === 0 && rayX < 0) || (side === 1 && rayY > 0)) texX = TEX - 1 - texX;
      return { dist, tile, texX, side };
    }
    return { dist: 64, tile: 1, texX: 0, side: 0 };
  },

  // Deuren staan in het midden van hun tegel en schuiven opzij
  hitDoor(door, tile, px, py, rayX, rayY) {
    let dist, along;
    if (door.vertical) {
      dist = (door.x + 0.5 - px) / rayX;   // waar raakt de straal de lijn x = midden van de tegel?
      along = py + dist * rayY - door.y;   // positie op de deur (0..1)
    } else {
      dist = (door.y + 0.5 - py) / rayY;
      along = px + dist * rayX - door.x;
    }
    if (!isFinite(dist) || dist <= 0 || along < 0 || along >= 1) return null; // mist de deur
    if (along < door.open) return null;                                       // door het open deel
    const texX = Math.floor((along - door.open) * TEX);
    return { dist, tile, texX, side: door.vertical ? 0 : 1 };
  },

  drawColumn(x, hit) {
    const buf = this.buf;
    const tex = TEXTURES[hit.tile] || TEXTURES[1];
    const lineH = VIEW_H / hit.dist;
    const top = VIEW_H / 2 - lineH / 2;
    const yStart = Math.max(0, Math.floor(top));
    const yEnd = Math.min(VIEW_H, Math.ceil(top + lineH));

    // donkerder op afstand ("mist") en voor één kant van de muren (nep-belichting)
    let shade = clamp(1.3 - hit.dist / 9, 0.12, 1);
    if (hit.side === 1) shade *= 0.72;

    for (let y = yStart; y < yEnd; y++) {
      const texY = Math.min(TEX - 1, Math.floor(((y - top) / lineH) * TEX));
      const c = tex[texY * TEX + hit.texX];
      const r = (c & 255) * shade;
      const g = ((c >> 8) & 255) * shade;
      const b = ((c >> 16) & 255) * shade;
      buf[y * W + x] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
    }
  },

  // Waar staat punt (x, y) van de kaart op het scherm?
  // We draaien het punt naar "camera-ruimte": depth = afstand recht vooruit, screenX = kolom op het scherm.
  project(player, x, y) {
    const sx = x - player.x, sy = y - player.y;
    const invDet = 1 / (player.planeX * player.dirY - player.dirX * player.planeY);
    const tx = invDet * (player.dirY * sx - player.dirX * sy);
    const depth = invDet * (-player.planeY * sx + player.planeX * sy);
    return { screenX: (W / 2) * (1 + tx / depth), depth };
  },

  // Elke sprite: { x, y, tex, scale, float (zweeft in het midden), hang (aan het plafond), bright (geen schaduw), tint (wit oplichten) }
  drawSprites(player, sprites) {
    const visible = [];
    for (const s of sprites) {
      const p = this.project(player, s.x, s.y);
      if (p.depth > 0.15) visible.push({ s, p });
    }
    visible.sort((a, b) => b.p.depth - a.p.depth); // ver weg eerst, dichtbij eroverheen
    for (const { s, p } of visible) this.drawSprite(s, p);
  },

  drawSprite(s, p) {
    const buf = this.buf;
    const size = (VIEW_H / p.depth) * (s.scale || 1);
    const floorY = VIEW_H / 2 + VIEW_H / (2 * p.depth); // waar de vloer op deze afstand zit
    const ceilY = VIEW_H / 2 - VIEW_H / (2 * p.depth); // waar het plafond op deze afstand zit
    const top = s.hang ? ceilY : s.float ? VIEW_H / 2 - size / 2 : floorY - size;
    const left = p.screenX - size / 2;

    const x0 = Math.max(0, Math.floor(left)), x1 = Math.min(W, Math.ceil(left + size));
    const y0 = Math.max(0, Math.floor(top)), y1 = Math.min(VIEW_H, Math.ceil(top + size));
    const shade = s.bright ? 1 : clamp(1.3 - p.depth / 9, 0.12, 1);

    for (let x = x0; x < x1; x++) {
      if (p.depth >= this.zBuffer[x]) continue; // muur staat ervoor
      const texX = Math.floor(((x - left) / size) * SPR_OUT);
      if (texX < 0 || texX >= SPR_OUT) continue;
      for (let y = y0; y < y1; y++) {
        const texY = Math.floor(((y - top) / size) * SPR_OUT);
        if (texY < 0 || texY >= SPR_OUT) continue;
        const c = s.tex[texY * SPR_OUT + texX];
        if (!c) continue; // doorzichtig
        let r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255;
        if (s.tint) {
          r = (r + 255) >> 1; g = (g + 255) >> 1; b = (b + 255) >> 1;
        } else {
          r *= shade; g *= shade; b *= shade;
        }
        buf[y * W + x] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
      }
    }
  },
};

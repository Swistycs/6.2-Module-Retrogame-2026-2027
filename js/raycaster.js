// De raycaster: tekent het 3D-beeld.
// Voor elke kolom pixels op het scherm schieten we één "straal" de kaart in (DDA-algoritme).
// Hoe verder de muur, hoe korter we de kolom tekenen. Zo ontstaat diepte.

const Raycaster = {
  image: null,      // ImageData van het 3D-beeld
  buf: null,        // dezelfde pixels als Uint32Array (sneller schrijven)
  zBuffer: null,    // afstand per kolom, later nodig om vijanden achter muren te verbergen
  rowColors: null,  // vaste kleuren voor plafond en vloer

  init(ctx) {
    this.image = ctx.createImageData(W, VIEW_H);
    this.buf = new Uint32Array(this.image.data.buffer);
    this.zBuffer = new Float32Array(W);

    // Plafond en vloer: verloop van licht (dichtbij) naar donker (horizon)
    this.rowColors = new Uint32Array(VIEW_H);
    const half = VIEW_H / 2;
    for (let y = 0; y < VIEW_H; y++) {
      if (y < half) {
        const f = 1 - y / half;
        this.rowColors[y] = rgb(14 + 22 * f, 12 + 10 * f, 20 + 16 * f);
      } else {
        const f = (y - half) / half;
        this.rowColors[y] = rgb(18 + 40 * f, 18 + 40 * f, 22 + 44 * f);
      }
    }
  },

  render(ctx, player, level) {
    const buf = this.buf;

    // 1. plafond en vloer
    for (let y = 0; y < VIEW_H; y++) buf.fill(this.rowColors[y], y * W, (y + 1) * W);

    // 2. muren, kolom voor kolom
    for (let x = 0; x < W; x++) {
      const cameraX = (2 * x) / W - 1; // -1 links, 0 midden, +1 rechts
      const rayX = player.dirX + player.planeX * cameraX;
      const rayY = player.dirY + player.planeY * cameraX;

      const hit = this.castRay(player.x, player.y, rayX, rayY, level);
      this.zBuffer[x] = hit.dist;
      this.drawColumn(x, hit);
    }

    ctx.putImageData(this.image, 0, 0);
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

      if (tile === DOOR) {
        const hit = this.hitDoor(level.door(mapX, mapY), px, py, rayX, rayY);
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
  hitDoor(door, px, py, rayX, rayY) {
    let dist, along;
    if (door.vertical) {
      dist = (door.x + 0.5 - px) / rayX;   // waar raakt de straal de lijn x = midden van de tegel?
      along = py + dist * rayY - door.y;   // positie op de deur (0..1)
    } else {
      dist = (door.y + 0.5 - py) / rayY;
      along = px + dist * rayX - door.x;
    }
    if (dist <= 0 || along < 0 || along >= 1) return null; // straal mist de deur binnen deze tegel
    if (along < door.open) return null;                     // straal gaat door het open deel
    const texX = Math.floor((along - door.open) * TEX);
    return { dist, tile: DOOR, texX, side: door.vertical ? 0 : 1 };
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
};

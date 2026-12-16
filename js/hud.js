// Alles wat over het 3D-beeld heen getekend wordt: wapen, HUD-balk en minimap.
const Hud = {
  // Het wapen onderin beeld: pixel-art uit weaponart.js, 2x vergroot
  drawWeapon(ctx, player) {
    const scale = 2;
    const art = WEAPON_ART[player.weapon];
    const bobX = Math.round(Math.sin(player.bob) * 4);
    const bobY = Math.round(Math.abs(Math.cos(player.bob)) * 4);

    // terugslag: na een schot schiet het wapen omlaag en komt dan terug
    const rate = WEAPONS[player.weapon].rate;
    let recoil = 0;
    if (player.weapon === 'knife') {
      // mes: steekt naar voren (omhoog in beeld) en komt terug
      if (player.stab > 0) recoil = -Math.round(Math.sin((player.stab / 0.2) * Math.PI) * 22);
    } else if (player.flash > 0) recoil = player.weapon === 'rotor' ? 4 : 8;
    else if (player.fireTimer > rate * 0.4) recoil = player.weapon === 'rotor' ? 2 : 4;

    const x = Math.round(W / 2 - 16 * scale + bobX);
    const y = VIEW_H - art.h * scale + 6 + bobY + recoil;

    if (player.flash > 0 && FLASH_ART[player.weapon]) {
      const flash = FLASH_ART[player.weapon];
      ctx.drawImage(flash.canvas, W / 2 - 8 * scale + bobX, y - flash.h * scale + 6, flash.w * scale, flash.h * scale);
    }
    ctx.drawImage(art.canvas, x, y, art.w * scale, art.h * scale);
  },

  background: null,

  // De achtergrond van de HUD maken we één keer: dezelfde metalen panelen als de muren, iets donkerder
  makeBackground() {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H - VIEW_H;
    const g = c.getContext('2d');
    const img = g.createImageData(c.width, c.height);
    const px = new Uint32Array(img.data.buffer);
    const tex = TEXTURES[1];
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) {
        px[y * c.width + x] = Raycaster.shadePixel(tex[((y + 12) % TEX) * TEX + (x % TEX)], 0.7);
      }
    }
    g.putImageData(img, 0, 0);
    // rand bovenaan: lichte lijn met schaduw eronder
    g.fillStyle = '#9aa3bd'; g.fillRect(0, 0, W, 1);
    g.fillStyle = '#5b647f'; g.fillRect(0, 1, W, 1);
    g.fillStyle = '#0a0b10'; g.fillRect(0, 2, W, 1);
    return c;
  },

  // Verzonken schermpje: donkere rand linksboven, lichte rand rechtsonder
  inset(ctx, x, y, w, h) {
    ctx.fillStyle = '#1a1d27'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#a5adc4'; ctx.fillRect(x, y + h, w + 1, 1); ctx.fillRect(x + w, y, 1, h + 1);
    ctx.fillStyle = '#06070b'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(0, 229, 255, 0.06)'; ctx.fillRect(x, y, w, h / 2); // glas-glans
  },

  drawBar(ctx, player, game) {
    const y = VIEW_H;
    if (!this.background) this.background = this.makeBackground();
    ctx.drawImage(this.background, 0, y);

    const box = (label, value, x, w, color = COLORS.text) => {
      this.inset(ctx, x, y + 6, w, 28);
      drawText(ctx, label, x + w / 2, y + 9, COLORS.dim, 1, 'center');
      drawText(ctx, value, x + w / 2, y + 18, color, 2, 'center');
    };

    box('DECK', game.levelIndex + 1, 4, 34);
    box('SCORE', player.score, 42, 62);
    box('LIVES', player.lives, 108, 34);
    this.drawFace(ctx, player, W / 2 - 13, y + 5);
    box('HEALTH', player.health + '%', 178, 50, player.health > 30 ? COLORS.text : COLORS.red);
    box('AMMO', player.ammo, 232, 36, player.ammo > 0 ? COLORS.accent : COLORS.red);

    // sleutelkaart: smal vakje, de kaart staat rechtop
    this.inset(ctx, 272, y + 6, 12, 28);
    if (player.keys.red) {
      ctx.fillStyle = '#d21e1e';
      ctx.fillRect(274, y + 12, 8, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(276, y + 14, 4, 2);
    }

    // plaatje van het wapen dat je vasthoudt
    this.inset(ctx, 288, y + 6, 28, 28);
    const icon = WEAPON_ICONS[player.weapon];
    ctx.drawImage(icon.canvas, Math.round(302 - icon.w / 2), Math.round(y + 20 - icon.h / 2));
  },

  // Een gezichtje achter een helm-vizier dat meer beschadigd raakt naarmate je health daalt
  drawFace(ctx, player, x, y) {
    const look = Math.floor(performance.now() / 1300) % 3 - 1; // kijkt soms links/rechts
    const px = (c, bx, by, bw, bh) => { ctx.fillStyle = c; ctx.fillRect(x + bx, y + by, bw, bh); };

    px('#5b647f', 0, 0, 26, 30);      // helm
    px('#8a93ad', 1, 1, 24, 2);
    px('#0e2a3a', 3, 4, 20, 20);      // vizier
    px('#c79a7c', 6, 7, 14, 16);      // gezicht

    if (player.hurtTimer > 0 || player.health <= 0) {
      px('#000000', 8, 12, 4, 1);     // ogen dichtgeknepen
      px('#000000', 15, 12, 4, 1);
      px('#5a1010', 10, 17, 6, 3);    // mond open
    } else {
      px('#ffffff', 8 + look, 11, 3, 2); // ogen
      px('#ffffff', 15 + look, 11, 3, 2);
      px('#000000', 9 + look, 11, 1, 2);
      px('#000000', 16 + look, 11, 1, 2);
      px('#7a4a3a', 10, 18, 6, 1);      // mond
    }

    if (player.health < 70) px('#a01818', 7, 8, 3, 5);
    if (player.health < 40) { px('#a01818', 16, 16, 4, 6); px('#7aa0b0', 4, 5, 1, 9); }
    if (player.health < 15) { px('#a01818', 9, 19, 8, 3); px('#7aa0b0', 20, 4, 1, 12); }
    px('#00e5ff', 3, 4, 20, 1);       // glans op het vizier
  },

  // Balk bovenin beeld met de naam en health van de eindbaas
  drawBossBar(ctx, boss) {
    const max = boss.maxHp;
    const w = 160, x = (W - w) / 2, y = 16;
    drawText(ctx, boss.def.name, W / 2, y - 1, COLORS.red, 1, 'center');
    this.inset(ctx, x, y + 6, w, 5);
    ctx.fillStyle = '#e43b44';
    ctx.fillRect(x, y + 6, Math.max(0, Math.round(w * boss.hp / max)), 5);
    ctx.fillStyle = '#ff8a8f';
    ctx.fillRect(x, y + 6, Math.max(0, Math.round(w * boss.hp / max)), 1);
  },

  drawMinimap(ctx, player, level) {
    const s = 3;
    ctx.globalAlpha = 0.8;
    for (let y = 0; y < level.height; y++) {
      for (let x = 0; x < level.width; x++) {
        const t = level.tile(x, y);
        if (t === 0 || !level.explored.has(x + ',' + y)) continue; // nog niet ontdekt
        if (t === SECRET && level.door(x, y).open > 0) continue; // geopend geheim paneel
        if (t === DOOR) ctx.fillStyle = '#00e5ff';
        else if (t === RED_DOOR) ctx.fillStyle = '#e43b44';
        else if (t === EXIT) ctx.fillStyle = '#39ff88';
        else ctx.fillStyle = '#8a93ad';
        ctx.fillRect(4 + x * s, 4 + y * s, s, s);
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = COLORS.accent;
    ctx.fillRect(4 + player.x * s - 1, 4 + player.y * s - 1, 2, 2);
    ctx.fillRect(4 + (player.x + player.dirX) * s, 4 + (player.y + player.dirY) * s, 1, 1);
  },
};

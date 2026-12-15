// Alles wat over het 3D-beeld heen getekend wordt: wapen, HUD-balk en minimap.
const Hud = {
  // Het wapen onderin beeld, opgebouwd uit rechthoekjes
  drawWeapon(ctx, player) {
    const bobX = Math.round(Math.sin(player.bob) * 3);
    const bobY = Math.round(Math.abs(Math.cos(player.bob)) * 3);
    const recoil = player.flash > 0 ? 4 : 0;
    const x = W / 2 + 10 + bobX;
    const y = VIEW_H - 38 + bobY + recoil;
    const box = (c, bx, by, bw, bh) => { ctx.fillStyle = c; ctx.fillRect(x + bx, y + by, bw, bh); };

    if (player.weapon === 'rifle') {
      if (player.flash > 0) {
        box('#b8ffd0', -9, -14, 20, 12);
        box('#ffffff', -4, -11, 10, 6);
      }
      box('#1f2a26', -8, -4, 18, 34);  // brede loop
      box('#3d5248', -7, -4, 5, 34);   // glans
      box('#111814', -4, -6, 10, 3);   // monding
      box('#39ff88', 4, 2, 3, 3);      // energielampjes
      box('#39ff88', 4, 8, 3, 3);
      box('#39ff88', 4, 14, 3, 3);
      box('#2b3a33', -14, 20, 30, 20); // body
      box('#c79a7c', -18, 27, 10, 10); // linkerhand
      box('#c79a7c', 10, 28, 12, 12);  // rechterhand
      return;
    }

    if (player.flash > 0) {
      box('#fff6a8', -6, -12, 14, 10);
      box('#ffffff', -3, -9, 8, 5);
    }
    box('#2c3245', -5, -2, 12, 30);   // loop
    box('#4b5675', -4, -2, 4, 30);    // glans
    box('#1a1e2b', -2, -3, 6, 2);     // monding
    box('#00e5ff', 4, 6, 2, 8);       // energielampje
    box('#3a4360', -9, 18, 22, 22);   // body
    box('#262b3b', 2, 26, 14, 14);    // greep
    box('#c79a7c', 8, 28, 12, 12);    // hand
  },

  drawBar(ctx, player, game) {
    const y = VIEW_H;
    ctx.fillStyle = COLORS.hud;
    ctx.fillRect(0, y, W, H - VIEW_H);
    ctx.fillStyle = COLORS.hudLine;
    ctx.fillRect(0, y, W, 1);

    const box = (label, value, x, w, color = COLORS.text) => {
      ctx.fillStyle = '#0b0d14';
      ctx.fillRect(x, y + 6, w, 28);
      drawText(ctx, label, x + w / 2, y + 9, COLORS.dim, 1, 'center');
      drawText(ctx, value, x + w / 2, y + 18, color, 2, 'center');
    };

    box('DECK', game.levelIndex + 1, 4, 34);
    box('SCORE', player.score, 42, 62);
    box('LIVES', player.lives, 108, 34);
    this.drawFace(ctx, player, W / 2 - 13, y + 5);
    box('HEALTH', player.health + '%', 178, 58, player.health > 30 ? COLORS.text : COLORS.red);
    box(player.weapon === 'rifle' ? 'GEWEER' : 'AMMO', player.ammo, 240, 40, player.ammo > 0 ? COLORS.accent : COLORS.red);

    // sleutelkaart
    box('KEY', '', 284, 32);
    if (player.keys.red) {
      ctx.fillStyle = '#d21e1e';
      ctx.fillRect(292, y + 18, 16, 11);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(294, y + 20, 5, 3);
    } else {
      drawText(ctx, '-', 300, y + 18, COLORS.text, 2, 'center');
    }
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

  drawMinimap(ctx, player, level) {
    const s = 3;
    ctx.globalAlpha = 0.8;
    for (let y = 0; y < level.height; y++) {
      for (let x = 0; x < level.width; x++) {
        const t = level.tile(x, y);
        if (t === 0) continue;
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

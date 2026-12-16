// De schermen buiten het spelen zelf: score-overzicht na een deck, briefing,
// game over / gewonnen en het invullen van je initialen.
// Elke functie krijgt "game" mee (het Game-object uit game.js) om de score en de tijd te lezen.
const Screens = {
  levelDone(game) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
    ctx.fillRect(0, 0, W, VIEW_H);

    const s = game.stats;
    const pct = (a, b) => (b ? Math.floor((a / b) * 100) : 100) + '%';
    const fmt = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

    drawText(ctx, `DECK ${game.levelIndex + 1} VOLTOOID`, W / 2, 14, COLORS.accent, 2, 'center');
    const rows = [
      ['VIJANDEN', pct(s.kills, s.totalKills)],
      ['DATACHIPS', pct(s.chips, s.totalChips)],
      ['GEHEIMEN', pct(s.secrets, s.totalSecrets)],
      ['TIJD', fmt(s.time)],
      ['PAR', fmt(LEVELS[game.levelIndex].par)],
      ['BONUS', String(game.bonus)],
    ];
    rows.forEach(([label, value], i) => {
      if (game.stateTime < 0.25 * (i + 1)) return; // regels verschijnen één voor één
      const y = 36 + i * 16;
      const last = i === rows.length - 1;
      drawText(ctx, label, 60, y, COLORS.text, 2);
      drawText(ctx, value, 260, y, last ? COLORS.accent : COLORS.text, 2, 'right');
    });
    if (game.stateTime > 1.5 && Math.floor(game.time * 2) % 2 === 0) {
      drawText(ctx, 'DRUK OP START', W / 2, 140, COLORS.text, 1, 'center');
    }
  },

  background(game, r, g, b) {
    ctx.fillStyle = '#05050a';
    ctx.fillRect(0, 0, W, H);
    const pulse = 0.5 + 0.5 * Math.sin(game.time * 2);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.15 + pulse * 0.15})`;
    ctx.fillRect(0, 0, W, H);
  },

  briefing(game) {
    Screens.background(game, 160, 20, 30);
    const level = LEVELS[game.levelIndex];
    drawText(ctx, 'MISSIE ' + (game.levelIndex + 1), W / 2, 24, COLORS.dim, 1, 'center');
    drawText(ctx, level.name.replace(/^DECK \d+ - /, ''), W / 2, 36, COLORS.accent, 3, 'center');
    level.briefing.forEach((line, i) => {
      // tekst verschijnt regel voor regel, als een bericht dat binnenkomt
      if (game.stateTime > 0.3 + i * 0.4) drawText(ctx, line, W / 2, 76 + i * 12, COLORS.text, 1, 'center');
    });
    drawText(ctx, 'MOEILIJKHEID: ' + game.difficulty.name, W / 2, 140, COLORS.dim, 1, 'center');
    if (game.stateTime > 0.5 && Math.floor(game.time * 2) % 2 === 0) {
      drawText(ctx, 'DRUK OP START', W / 2, 166, COLORS.accent, 2, 'center');
    }
  },

  // Game over (rood) of het einde van het spel (de ontsnapping)
  end(game) {
    if (game.state === 'victory') return Screens.ending(game);
    Screens.background(game, 160, 20, 30);
    drawText(ctx, 'GAME', W / 2, 30, COLORS.red, 5, 'center');
    drawText(ctx, 'OVER', W / 2, 62, COLORS.red, 5, 'center');
    drawText(ctx, 'DE HUURLINGEN HEBBEN HUN WERK GEDAAN', W / 2, 98, COLORS.dim, 1, 'center');
    drawText(ctx, 'SCORE', W / 2, 114, COLORS.dim, 1, 'center');
    drawText(ctx, String(game.player.score), W / 2, 124, COLORS.text, 3, 'center');
    if (game.stateTime > 1.5 && Math.floor(game.time * 2) % 2 === 0) {
      drawText(ctx, 'DRUK OP START', W / 2, 170, COLORS.accent, 1, 'center');
    }
  },

  // Het einde: de capsule vliegt weg, het station ontploft, daarna je totalen
  ending(game) {
    const t = game.stateTime;
    ctx.fillStyle = '#02020a';
    ctx.fillRect(0, 0, W, H);

    // sterren die voorbij schieten: elke ster heeft een vaste plek (hash) en schuift naar links
    for (let i = 0; i < 70; i++) {
      const speed = 20 + hash(i, 1, 60) * 80;
      const x = (hash(i, 2, 61) * W * 2 - t * speed) % W;
      const y = hash(i, 3, 62) * H;
      ctx.fillStyle = speed > 70 ? '#ffffff' : '#7d88b0';
      ctx.fillRect(Math.floor(x < 0 ? x + W : x), Math.floor(y), speed > 70 ? 2 : 1, 1);
    }

    // het station: wordt kleiner en ontploft na 3 seconden
    const sx = 230 + t * 6, sy = 70, size = Math.max(2, 40 - t * 6);
    if (t < 3) {
      ctx.fillStyle = '#5b647f';
      ctx.fillRect(sx - size / 2, sy - size / 6, size, size / 3);      // ring
      ctx.fillRect(sx - size / 8, sy - size / 2, size / 4, size);      // toren
      if (Math.floor(t * 4) % 2 === 0) { ctx.fillStyle = '#e43b44'; ctx.fillRect(sx, sy, 2, 2); } // alarmlicht
    } else if (t < 5) {
      const r = (t - 3) * 40; // ontploffing: groeiende cirkels die vervagen
      ctx.globalAlpha = Math.max(0, 1 - (t - 3) / 2);
      for (const [color, f] of [['#ffd23f', 1], ['#e43b44', 0.7], ['#ffffff', 0.35]]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(sx, sy, r * f, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // de capsule: een klein schip links in beeld
    const cy = 110 + Math.sin(t * 2) * 3;
    ctx.fillStyle = '#c0c8e0'; ctx.fillRect(60, cy, 18, 6);
    ctx.fillStyle = '#00e5ff'; ctx.fillRect(74, cy + 1, 3, 3);
    ctx.fillStyle = Math.floor(t * 10) % 2 ? '#ffd23f' : '#e43b44'; ctx.fillRect(56, cy + 1, 4, 4); // motor

    // tekst die regel voor regel verschijnt
    const lines = [
      [5, 'DE CAPSULE KOPPELT LOS.'],
      [6, 'ACHTER JE VERDWIJNT HELIX-4 IN EEN ZEE VAN VUUR.'],
      [7.5, 'HET BEDRIJF WILDE GEEN GETUIGEN.'],
      [8.5, 'NU HEEFT HET ER EEN DIE ALLES GAAT VERTELLEN.'],
    ];
    if (t > 4.5) drawText(ctx, 'ONTSNAPT!', W / 2, 14, COLORS.accent, 3, 'center');
    lines.forEach(([at, text], i) => {
      if (t > at) drawText(ctx, text, W / 2, 132 + i * 9, COLORS.text, 1, 'center');
    });

    // totalen
    if (t > 10) {
      const tot = game.totals;
      const pct = (a, b) => (b ? Math.floor((a / b) * 100) : 100) + '%';
      const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
      ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
      ctx.fillRect(70, 40, 180, 80);
      const rows = [
        ['SCORE', String(game.player.score)],
        ['VIJANDEN', pct(tot.kills, tot.totalKills)],
        ['GEHEIMEN', pct(tot.secrets, tot.totalSecrets)],
        ['TIJD', fmt(tot.time)],
        ['MOEILIJKHEID', String(DIFFICULTIES.indexOf(game.difficulty) + 1) + '/4'],
      ];
      rows.forEach(([label, value], i) => {
        if (t < 10 + i * 0.3) return;
        drawText(ctx, label, 80, 48 + i * 14, COLORS.dim, 1);
        drawText(ctx, value, 240, 46 + i * 14, i === 0 ? COLORS.accent : COLORS.text, 2, 'right');
      });
    }
    if (t > 4 && Math.floor(game.time * 2) % 2 === 0) {
      drawText(ctx, 'DRUK OP START', W / 2, 188, COLORS.accent, 1, 'center');
    }
  },

  nameEntry(game) {
    Screens.background(game, 40, 60, 160);
    drawText(ctx, 'NIEUWE HIGHSCORE!', W / 2, 24, COLORS.accent, 2, 'center');
    drawText(ctx, String(game.player.score), W / 2, 48, COLORS.text, 3, 'center');

    const n = game.nameEntry;
    for (let i = 0; i < 3; i++) {
      const x = W / 2 - 36 + i * 28;
      const active = i === n.pos;
      if (!active || Math.floor(game.time * 4) % 2 === 0) {
        drawText(ctx, String.fromCharCode(65 + n.letters[i]), x + 6, 88, active ? COLORS.accent : COLORS.text, 4);
      }
      ctx.fillStyle = active ? COLORS.accent : COLORS.dim;
      ctx.fillRect(x + 4, 112, 16, 2);
    }
    drawText(ctx, 'OMHOOG/OMLAAG: LETTER KIEZEN', W / 2, 140, COLORS.dim, 1, 'center');
    drawText(ctx, 'VUUR: VOLGENDE LETTER', W / 2, 150, COLORS.dim, 1, 'center');
  },
};

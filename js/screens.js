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

  end(game) {
    const victory = game.state === 'victory';
    if (victory) {
      Screens.background(game, 20, 160, 70);
      drawText(ctx, 'ONTSNAPT!', W / 2, 36, COLORS.accent, 5, 'center');
      drawText(ctx, 'HET STATION IS VERLOREN', W / 2, 80, COLORS.text, 1, 'center');
      drawText(ctx, 'MAAR JIJ LEEFT NOG', W / 2, 90, COLORS.text, 1, 'center');
    } else {
      Screens.background(game, 160, 20, 30);
      drawText(ctx, 'GAME', W / 2, 30, COLORS.red, 5, 'center');
      drawText(ctx, 'OVER', W / 2, 62, COLORS.red, 5, 'center');
      drawText(ctx, 'DE HUURLINGEN HEBBEN HUN WERK GEDAAN', W / 2, 98, COLORS.dim, 1, 'center');
    }
    drawText(ctx, 'SCORE', W / 2, 114, COLORS.dim, 1, 'center');
    drawText(ctx, String(game.player.score), W / 2, 124, COLORS.text, 3, 'center');
    if (game.stateTime > 1.5 && Math.floor(game.time * 2) % 2 === 0) {
      drawText(ctx, 'DRUK OP START', W / 2, 170, COLORS.accent, 1, 'center');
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

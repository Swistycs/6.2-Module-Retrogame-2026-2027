// Hoofdmenu, missie- en moeilijkheidskeuze, uitleg, credits, highscores en het pauzemenu.
//
// Elk menuscherm is een lijstje items: { label, action }.
// Omhoog/omlaag kiest een item, vuur/start voert het uit, B/Esc gaat terug.

// Welke decks je al hebt gehaald (bewaard in de browser)
const Progress = {
  key: 'dead-station-progress',
  unlocked: 0, // hoogste deck dat je mag kiezen (0 = alleen deck 1)

  load() {
    try {
      this.unlocked = JSON.parse(localStorage.getItem(this.key)).unlocked || 0;
    } catch (e) {
      this.unlocked = 0;
    }
  },

  unlock(index) {
    if (index <= this.unlocked) return;
    this.unlocked = Math.min(index, LEVELS.length - 1);
    try {
      localStorage.setItem(this.key, JSON.stringify({ unlocked: this.unlocked }));
    } catch (e) {
      // geen opslag beschikbaar
    }
  },
};

const HELP_PAGES = [
  {
    title: 'HET VERHAAL',
    lines: [
      'JE WERKT OP RUIMTESTATION HELIX-4.',
      'IN HET LAB IS IETS VRESELIJK MISGEGAAN.',
      'HET BEDRIJF WIL GEEN GETUIGEN EN STUURT',
      'GEWAPENDE HUURLINGEN OM OP TE RUIMEN.',
      '',
      'JIJ BENT DE LAATSTE GETUIGE.',
      'ONTSNAP VIA VIJF DECKS NAAR DE CAPSULE.',
    ],
  },
  {
    title: 'BESTURING',
    lines: [
      'PIJLTJES             LOPEN EN DRAAIEN',
      'CTRL                 SCHIETEN',
      'SPATIE               DEUR, LIFT, PANEEL',
      'ALT + PIJLTJES       ZIJWAARTS LOPEN',
      'SHIFT                RENNEN',
      '1 2 3 4              MES/PISTOOL/GEWEER/ROTOR',
      'TAB                  KAART',
      'ESC                  PAUZE    F  VOLLEDIG SCHERM',
    ],
  },
  {
    title: 'TIPS',
    lines: [
      'ELK DECK HEEFT EEN RODE SLEUTELKAART.',
      'ZONDER KAART GAAT DE RODE DEUR NIET OPEN.',
      '',
      'SOMMIGE MUREN ZIJN GEHEIME PANELEN.',
      'DRUK OVERAL OP GEBRUIKEN!',
      '',
      'SCHIETEN MAAKT LAWAAI. HET MES IS STIL.',
      'BEWAKERS LATEN MUNITIE OF HUN WAPEN VALLEN.',
    ],
  },
];

const Menu = {
  screen: 'main',  // main, missions, difficulty, help, scores, credits
  index: 0,        // gekozen item
  page: 0,         // pagina bij de uitleg
  startDeck: 0,    // met welk deck een nieuw spel begint
  demo: null,      // camera die rondkijkt in deck 1, als achtergrond

  open(screen) {
    this.screen = screen;
    this.index = 0;
    this.page = 0;
  },

  // De items van het huidige scherm
  items() {
    switch (this.screen) {
      case 'main':
        return [
          { label: 'NIEUW SPEL', action: () => { this.startDeck = 0; this.open('difficulty'); } },
          { label: 'MISSIE KIEZEN', action: () => this.open('missions') },
          { label: 'HOE SPEEL JE', action: () => this.open('help') },
          { label: 'HIGHSCORES', action: () => this.open('scores') },
          { label: 'GELUID: ' + (Sfx.muted ? 'UIT' : 'AAN'), action: () => toggleSound() },
          { label: 'CREDITS', action: () => this.open('credits') },
        ];
      case 'missions':
        return LEVELS.map((level, i) => ({
          label: level.name,
          locked: i > Progress.unlocked,
          action: () => { this.startDeck = i; this.open('difficulty'); },
        }));
      case 'difficulty':
        return DIFFICULTIES.map((d) => ({
          label: d.name,
          info: d.info,
          action: () => {
            Game.difficulty = d;
            Game.newGame(this.startDeck);
          },
        }));
      default:
        return [];
    }
  },

  update(dt) {
    if (this.demo) this.demo.cam.rotate(dt * 0.15);

    const back = Input.pressed('back') || Input.pressed('use');
    const ok = Input.pressed('fire') || Input.pressed('start');

    // schermen zonder lijstje: uitleg (bladeren), highscores en credits
    if (this.screen === 'help') {
      if (Input.pressed('right') || ok) {
        this.page++;
        Sfx.menuMove();
        if (this.page >= HELP_PAGES.length) this.open('main');
      }
      if (Input.pressed('left') && this.page > 0) { this.page--; Sfx.menuMove(); }
      if (back) this.open('main');
      return;
    }
    if (this.screen === 'scores' || this.screen === 'credits') {
      if (ok || back) this.open('main');
      return;
    }

    const items = this.items();
    if (Input.pressed('up')) { this.index = (this.index + items.length - 1) % items.length; Sfx.menuMove(); }
    if (Input.pressed('down')) { this.index = (this.index + 1) % items.length; Sfx.menuMove(); }
    if (ok) {
      const item = items[this.index];
      if (item.locked) {
        Sfx.locked();
      } else {
        Sfx.menuSelect();
        item.action();
      }
    }
    if (back && this.screen !== 'main') {
      this.open(this.screen === 'difficulty' && this.startDeck > 0 ? 'missions' : 'main');
    }
  },

  // ---------------- tekenen ----------------

  draw() {
    this.drawDemoBackground();
    this.drawLogo();

    switch (this.screen) {
      case 'main': this.drawList('HOOFDMENU', 2); break;
      case 'missions': this.drawList('KIES EEN MISSIE', 2); break;
      case 'difficulty': this.drawList('HOE ZWAAR WIL JE HET?', 1); break;
      case 'help': this.drawHelp(); break;
      case 'scores': this.drawScores(); break;
      case 'credits': this.drawCredits(); break;
    }
  },

  // Achtergrond: langzaam rondkijken in deck 1, donker gemaakt
  drawDemoBackground() {
    if (!this.demo) {
      const cam = new Player();
      cam.placeAt(12.5, 3.5);
      this.demo = { level: new Level(LEVELS[0].map), cam };
    }
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    Raycaster.render(ctx, this.demo.cam, this.demo.level, []);
    ctx.fillStyle = 'rgba(4, 4, 10, 0.72)';
    ctx.fillRect(0, 0, W, H);
  },

  drawLogo() {
    drawText(ctx, 'DEAD', W / 2 - 4, 8, COLORS.red, 4, 'right');
    drawText(ctx, 'STATION', W / 2 + 4, 8, COLORS.text, 4, 'left');
  },

  // Paneel met omlijning, zoals de HUD
  drawPanel(x, y, w, h) {
    ctx.fillStyle = 'rgba(8, 10, 16, 0.85)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#5b647f';
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillStyle = '#1a1d27';
    ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillRect(x + w - 1, y, 1, h);
  },

  drawList(title, scale) {
    const items = this.items();
    const rowH = scale === 2 ? 16 : 22;
    const top = 44;
    this.drawPanel(30, top - 8, W - 60, items.length * rowH + 30);
    drawText(ctx, title, W / 2, top - 2, COLORS.dim, 1, 'center');

    items.forEach((item, i) => {
      const y = top + 14 + i * rowH;
      const selected = i === this.index;
      let color = selected ? COLORS.accent : COLORS.text;
      if (item.locked) color = '#3a4058';
      const label = item.locked ? item.label.replace(/[A-Z0-9]/g, '?') : item.label;
      drawText(ctx, label, W / 2, y, color, scale, 'center');
      if (item.info && selected) drawText(ctx, item.info, W / 2, y + 8, COLORS.dim, 1, 'center');
      if (selected && Math.floor(Game.time * 3) % 2 === 0) {
        const half = (label.length * 4 * scale) / 2;
        drawText(ctx, '>', W / 2 - half - 10, y, COLORS.red, scale);
        drawText(ctx, '<', W / 2 + half + 4, y, COLORS.red, scale);
      }
    });

    drawText(ctx, 'OMHOOG/OMLAAG: KIEZEN   VUUR: OK   B: TERUG', W / 2, 188, '#5b647f', 1, 'center');
  },

  drawHelp() {
    const page = HELP_PAGES[this.page];
    this.drawPanel(20, 38, W - 40, 128);
    drawText(ctx, page.title, W / 2, 46, COLORS.accent, 2, 'center');
    page.lines.forEach((line, i) => drawText(ctx, line, 36, 70 + i * 11, COLORS.text, 1));
    drawText(ctx, `PAGINA ${this.page + 1}/${HELP_PAGES.length}`, W / 2, 156, COLORS.dim, 1, 'center');
    drawText(ctx, 'VUUR: VOLGENDE   B: TERUG', W / 2, 188, '#5b647f', 1, 'center');
  },

  drawScores() {
    this.drawPanel(30, 38, W - 60, 128);
    drawText(ctx, 'HIGHSCORES', W / 2, 46, COLORS.accent, 2, 'center');
    Highscores.list.forEach((h, i) => {
      const y = 70 + i * 18;
      const color = i === 0 ? COLORS.accent : COLORS.text;
      drawText(ctx, `${i + 1}. ${h.name}`, 56, y, color, 2);
      drawText(ctx, String(h.score), 230, y, color, 2, 'right');
      drawText(ctx, 'DECK ' + h.deck, 240, y + 3, COLORS.dim, 1);
    });
    drawText(ctx, 'B: TERUG', W / 2, 188, '#5b647f', 1, 'center');
  },

  drawCredits() {
    this.drawPanel(30, 38, W - 60, 128);
    const lines = [
      ['GEMAAKT DOOR', COLORS.dim], [MAKER, COLORS.accent], ['', null],
      ['MODULE RETROGAME 6.2', COLORS.text], ['', null],
      ['ALLE GRAPHICS EN GELUIDEN', COLORS.dim], ['ZIJN GEMAAKT MET CODE', COLORS.dim], ['', null],
      ['MET HULP VAN AI (CLAUDE)', COLORS.dim],
    ];
    lines.forEach(([text, color], i) => {
      if (text) drawText(ctx, text, W / 2, 50 + i * 12, color, i === 1 ? 2 : 1, 'center');
    });
    drawText(ctx, 'B: TERUG', W / 2, 188, '#5b647f', 1, 'center');
  },

  // ---------------- pauzemenu ----------------

  pauseItems() {
    return [
      { label: 'VERDER SPELEN', action: () => Game.resume() },
      { label: 'GELUID: ' + (Sfx.muted ? 'UIT' : 'AAN'), action: () => toggleSound() },
      { label: 'STOPPEN', action: () => Game.quitToMenu() },
    ];
  },

  updatePause() {
    const items = this.pauseItems();
    if (Input.pressed('up')) { this.index = (this.index + items.length - 1) % items.length; Sfx.menuMove(); }
    if (Input.pressed('down')) { this.index = (this.index + 1) % items.length; Sfx.menuMove(); }
    if (Input.pressed('fire') || Input.pressed('start')) { Sfx.menuSelect(); items[this.index].action(); return; }
    if (Input.pressed('pause') || Input.pressed('use')) Game.resume();
  },

  drawPause() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, W, VIEW_H);
    this.drawPanel(80, 34, W - 160, 92);
    drawText(ctx, 'PAUZE', W / 2, 44, COLORS.accent, 3, 'center');
    this.pauseItems().forEach((item, i) => {
      const selected = i === this.index;
      const y = 74 + i * 16;
      drawText(ctx, item.label, W / 2, y, selected ? COLORS.accent : COLORS.text, 2, 'center');
      if (selected && Math.floor(Game.time * 3) % 2 === 0) {
        drawText(ctx, '>', W / 2 - item.label.length * 4 - 10, y, COLORS.red, 2);
      }
    });
  },
};

function toggleSound() {
  Sfx.muted = !Sfx.muted;
  if (Sfx.muted) Sfx.stopAmbient();
  try {
    localStorage.setItem('dead-station-muted', Sfx.muted ? '1' : '0');
  } catch (e) {
    // geen opslag beschikbaar
  }
}

// Hoofdbestand: game-states, de gameloop en het schalen van het scherm.
//
// States (schermen) van de game:
//   title      titelscherm, wisselt af met de highscores
//   play       spelen
//   dying      je bent dood: het scherm kleurt rood
//   levelDone  deck gehaald: score-overzicht
//   gameover   alle levens op
//   victory    alle decks gehaald
//   enterName  initialen invullen voor de highscorelijst

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;
ctx.imageSmoothingEnabled = false; // vergrote pixel-art scherp houden

const Game = {
  state: 'title',
  time: 0,        // totale tijd, voor knipperen en animaties
  stateTime: 0,   // hoe lang we al in de huidige state zitten
  levelIndex: 0,
  level: null,
  player: null,
  enemies: [],
  items: [],
  projectiles: [],
  stats: null,
  scoreAtLevelStart: 0,
  bonus: 0,
  showMap: false,
  shake: 0,
  flash: { color: '#000', time: 0, max: 1 },
  msg: { text: '', time: 0 },
  nameEntry: null,

  setState(state) {
    this.state = state;
    this.stateTime = 0;
  },

  newGame() {
    this.player = new Player();
    this.loadLevel(0);
  },

  loadLevel(index) {
    this.levelIndex = index;
    const data = LEVELS[index];
    this.level = new Level(data.map);
    this.player.placeAt(this.level.start.x, this.level.start.y);

    this.enemies = [];
    this.items = [];
    this.projectiles = [];
    for (const spawn of this.level.spawns) {
      if (ENEMY_TYPES[spawn.kind]) this.enemies.push(new Enemy(spawn.kind, spawn.x, spawn.y));
      else this.items.push(new Item(spawn.kind, spawn.x, spawn.y));
    }

    this.stats = {
      kills: 0,
      totalKills: this.enemies.length,
      chips: 0,
      totalChips: this.items.filter((i) => i.kind === 'chip').length,
      secrets: 0,
      totalSecrets: this.level.totalSecrets,
      time: 0,
    };
    this.scoreAtLevelStart = this.player.score;
    Particles.clear();
    this.setState('play');
    this.message(data.name, 3);
    Sfx.startAmbient();
  },

  message(text, time = 2) {
    this.msg = { text, time };
  },

  flashScreen(color, time) {
    this.flash = { color, time, max: time };
  },

  // De speler schiet: raak de dichtstbijzijnde vijand in het midden van het beeld
  playerShoot(damage) {
    let target = null;
    let hit = null;
    let nearest = Raycaster.zBuffer[W >> 1]; // verder dan de muur in het midden kun je niet raken
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const p = Raycaster.project(this.player, e.x, e.y);
      if (p.depth < 0.2 || p.depth >= nearest) continue;
      const size = (VIEW_H / p.depth) * e.def.scale;
      if (Math.abs(p.screenX - W / 2) < size * 0.35) {
        target = e;
        hit = p;
        nearest = p.depth;
      }
    }

    if (target) {
      target.hurt(damage, this);
      const size = (VIEW_H / hit.depth) * target.def.scale;
      const floorY = VIEW_H / 2 + VIEW_H / (2 * hit.depth);
      Particles.spawn(hit.screenX, floorY - size * 0.45, 12, '#b01818', 50, 0.4);
    }

    // het geluid van een schot maakt vijanden in de buurt wakker, ook door muren heen
    for (const e of this.enemies) {
      if (e.state === 'idle' && Math.hypot(e.x - this.player.x, e.y - this.player.y) < 7) e.alert();
    }
  },

  foundSecret() {
    this.stats.secrets++;
    this.player.score += 500;
    this.message('GEHEIME RUIMTE GEVONDEN! +500', 3);
    this.flashScreen('#39ff88', 0.4);
  },

  onEnemyKilled(enemy) {
    this.stats.kills++;
    this.player.score += enemy.def.score;
  },

  playerDied() {
    Sfx.die();
    Sfx.stopAmbient();
    this.setState('dying');
  },

  levelComplete() {
    const s = this.stats;
    this.bonus = Math.max(0, Math.floor(LEVELS[this.levelIndex].par - s.time)) * 10;
    if (s.kills === s.totalKills) this.bonus += 1000;
    if (s.chips === s.totalChips) this.bonus += 1000;
    if (s.secrets === s.totalSecrets) this.bonus += 1000;
    this.player.score += this.bonus;
    Sfx.stopAmbient();
    Sfx.levelDone();
    this.setState('levelDone');
  },

  endGame(victory) {
    Sfx.stopAmbient();
    if (victory) Sfx.levelDone();
    else Sfx.gameOver();
    this.setState(victory ? 'victory' : 'gameover');
  },

  afterGame() {
    if (Highscores.qualifies(this.player.score)) {
      this.nameEntry = { letters: [0, 0, 0], pos: 0 };
      this.setState('enterName');
    } else {
      this.setState('title');
    }
  },

  // ---------------- update ----------------

  update(dt) {
    this.time += dt;
    this.stateTime += dt;
    const confirm = Input.pressed('start') || Input.pressed('fire');

    switch (this.state) {
      case 'title':
        if (confirm) this.newGame();
        break;

      case 'play':
        this.updatePlay(dt);
        break;

      case 'dying':
        this.updateEffects(dt);
        if (this.stateTime > 2) {
          const p = this.player;
          p.lives--;
          if (p.lives <= 0) {
            this.endGame(false);
          } else {
            p.score = this.scoreAtLevelStart; // punten van dit deck tellen niet
            p.resetLoadout();
            this.loadLevel(this.levelIndex);
          }
        }
        break;

      case 'levelDone':
        if (this.stateTime > 1.5 && confirm) {
          if (this.levelIndex + 1 < LEVELS.length) this.loadLevel(this.levelIndex + 1);
          else this.endGame(true);
        }
        break;

      case 'gameover':
      case 'victory':
        if ((this.stateTime > 1.5 && confirm) || this.stateTime > 8) this.afterGame();
        break;

      case 'enterName':
        this.updateNameEntry();
        break;
    }
  },

  updatePlay(dt) {
    this.stats.time += dt;
    if (Input.pressed('map')) this.showMap = !this.showMap;

    this.player.update(dt, this);
    if (this.state !== 'play') return; // bijvoorbeeld net de uitgang gebruikt

    for (const e of this.enemies) e.update(dt, this);
    for (const p of this.projectiles) p.update(dt, this);
    this.projectiles = this.projectiles.filter((p) => p.alive);

    for (const item of this.items) {
      if (!item.taken && Math.hypot(item.x - this.player.x, item.y - this.player.y) < PICKUP_RANGE) {
        item.tryPickup(this);
      }
    }

    this.level.update(dt, [this.player, ...this.enemies.filter((e) => e.alive)]);
    this.updateEffects(dt);
  },

  updateEffects(dt) {
    Particles.update(dt);
    this.shake *= 0.85;
    this.flash.time -= dt;
    this.msg.time -= dt;
  },

  updateNameEntry() {
    const n = this.nameEntry;
    if (Input.pressed('up')) n.letters[n.pos] = (n.letters[n.pos] + 1) % 26;
    if (Input.pressed('down')) n.letters[n.pos] = (n.letters[n.pos] + 25) % 26;
    if (Input.pressed('left') && n.pos > 0) n.pos--;
    if (Input.pressed('right') || Input.pressed('fire') || Input.pressed('start')) {
      n.pos++;
      Sfx.empty();
      if (n.pos === 3) {
        const name = n.letters.map((i) => String.fromCharCode(65 + i)).join('');
        Highscores.add(name, this.player.score, this.levelIndex + 1);
        Sfx.pickup();
        this.setState('title');
        this.stateTime = 6; // meteen de highscorelijst laten zien
      }
    }
  },

  // ---------------- tekenen ----------------

  draw() {
    switch (this.state) {
      case 'title': return this.drawTitle();
      case 'enterName': return this.drawNameEntry();
      case 'gameover':
      case 'victory': return this.drawEnd();
      default: return this.drawPlay();
    }
  },

  drawPlay() {
    const sprites = [];
    for (const item of this.items) if (!item.taken) sprites.push(item.sprite());
    for (const e of this.enemies) sprites.push(e.sprite());
    for (const p of this.projectiles) sprites.push(p.sprite());

    Raycaster.render(ctx, this.player, this.level, sprites);
    Particles.draw(ctx);

    if (this.state === 'play' || this.state === 'levelDone') {
      // schermschudden: verschuif alleen het wapen, het 3D-beeld staat via putImageData vast
      ctx.save();
      ctx.translate(Math.round(rand(-1, 1) * this.shake), Math.round(rand(-1, 1) * this.shake));
      Hud.drawWeapon(ctx, this.player);
      ctx.restore();

      // klein vizier in het midden
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(W / 2, VIEW_H / 2 - 2, 1, 5);
      ctx.fillRect(W / 2 - 2, VIEW_H / 2, 5, 1);
    }

    // gekleurde flits (rood = geraakt, geel = iets opgepakt)
    if (this.flash.time > 0) {
      ctx.globalAlpha = 0.35 * (this.flash.time / this.flash.max);
      ctx.fillStyle = this.flash.color;
      ctx.fillRect(0, 0, W, VIEW_H);
      ctx.globalAlpha = 1;
    }

    // fade-in vanuit zwart aan het begin van een level
    if (this.state === 'play' && this.stateTime < 0.8) {
      ctx.fillStyle = `rgba(0, 0, 0, ${1 - this.stateTime / 0.8})`;
      ctx.fillRect(0, 0, W, VIEW_H);
    }

    if (this.state === 'dying') {
      ctx.fillStyle = `rgba(110, 0, 0, ${Math.min(0.85, this.stateTime / 1.5)})`;
      ctx.fillRect(0, 0, W, VIEW_H);
      if (this.stateTime > 0.6) drawText(ctx, 'JE BENT DOOD', W / 2, 70, COLORS.text, 3, 'center');
    }

    if (this.showMap && this.state === 'play') Hud.drawMinimap(ctx, this.player, this.level);
    if (this.msg.time > 0 && this.state === 'play') {
      drawText(ctx, this.msg.text, W / 2, 6, COLORS.accent, 1, 'center');
    }

    Hud.drawBar(ctx, this.player, this);

    if (this.state === 'levelDone') this.drawLevelDone();
  },

  drawLevelDone() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
    ctx.fillRect(0, 0, W, VIEW_H);

    const s = this.stats;
    const pct = (a, b) => (b ? Math.floor((a / b) * 100) : 100) + '%';
    const fmt = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

    drawText(ctx, `DECK ${this.levelIndex + 1} VOLTOOID`, W / 2, 14, COLORS.accent, 2, 'center');
    const rows = [
      ['VIJANDEN', pct(s.kills, s.totalKills)],
      ['DATACHIPS', pct(s.chips, s.totalChips)],
      ['GEHEIMEN', pct(s.secrets, s.totalSecrets)],
      ['TIJD', fmt(s.time)],
      ['PAR', fmt(LEVELS[this.levelIndex].par)],
      ['BONUS', String(this.bonus)],
    ];
    rows.forEach(([label, value], i) => {
      if (this.stateTime < 0.25 * (i + 1)) return; // regels verschijnen één voor één
      const y = 36 + i * 16;
      const last = i === rows.length - 1;
      drawText(ctx, label, 60, y, COLORS.text, 2);
      drawText(ctx, value, 260, y, last ? COLORS.accent : COLORS.text, 2, 'right');
    });
    if (this.stateTime > 1.5 && Math.floor(this.time * 2) % 2 === 0) {
      drawText(ctx, 'DRUK OP START', W / 2, 140, COLORS.text, 1, 'center');
    }
  },

  drawBackground(r, g, b) {
    ctx.fillStyle = '#05050a';
    ctx.fillRect(0, 0, W, H);
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 2);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.15 + pulse * 0.15})`;
    ctx.fillRect(0, 0, W, H);
  },

  drawTitle() {
    this.drawBackground(160, 20, 30); // rode noodverlichting die langzaam pulseert

    const page = Math.floor(this.stateTime / 6) % 2;
    if (page === 0) {
      drawText(ctx, 'DEAD', W / 2, 34, COLORS.red, 6, 'center');
      drawText(ctx, 'STATION', W / 2, 70, COLORS.text, 5, 'center');
      drawText(ctx, 'NIEMAND HEEFT HET STATION ZIEN VERLATEN', W / 2, 110, COLORS.dim, 1, 'center');
    } else {
      drawText(ctx, 'HIGHSCORES', W / 2, 20, COLORS.accent, 3, 'center');
      Highscores.list.forEach((h, i) => {
        const y = 52 + i * 16;
        const color = i === 0 ? COLORS.accent : COLORS.text;
        drawText(ctx, `${i + 1}. ${h.name}`, 56, y, color, 2);
        drawText(ctx, String(h.score), 236, y, color, 2, 'right');
        drawText(ctx, 'DECK ' + h.deck, 248, y + 3, COLORS.dim, 1);
      });
    }

    if (Math.floor(this.time * 2) % 2 === 0) {
      drawText(ctx, 'PRESS START', W / 2, 140, COLORS.accent, 2, 'center');
    }
    drawText(ctx, 'JOYSTICK: LOPEN  A: SCHIETEN  B: GEBRUIKEN  C: WAPEN', W / 2, 176, '#5b647f', 1, 'center');
    drawText(ctx, 'M: KAART  F: VOLLEDIG SCHERM', W / 2, 186, '#5b647f', 1, 'center');
  },

  drawEnd() {
    const victory = this.state === 'victory';
    if (victory) {
      this.drawBackground(20, 160, 70);
      drawText(ctx, 'ONTSNAPT!', W / 2, 36, COLORS.accent, 5, 'center');
      drawText(ctx, 'HET STATION IS VERLOREN', W / 2, 80, COLORS.text, 1, 'center');
      drawText(ctx, 'MAAR JIJ LEEFT NOG', W / 2, 90, COLORS.text, 1, 'center');
    } else {
      this.drawBackground(160, 20, 30);
      drawText(ctx, 'GAME', W / 2, 30, COLORS.red, 5, 'center');
      drawText(ctx, 'OVER', W / 2, 62, COLORS.red, 5, 'center');
      drawText(ctx, 'HET STATION HEEFT EEN NIEUWE BEWONER', W / 2, 98, COLORS.dim, 1, 'center');
    }
    drawText(ctx, 'SCORE', W / 2, 114, COLORS.dim, 1, 'center');
    drawText(ctx, String(this.player.score), W / 2, 124, COLORS.text, 3, 'center');
    if (this.stateTime > 1.5 && Math.floor(this.time * 2) % 2 === 0) {
      drawText(ctx, 'DRUK OP START', W / 2, 170, COLORS.accent, 1, 'center');
    }
  },

  drawNameEntry() {
    this.drawBackground(40, 60, 160);
    drawText(ctx, 'NIEUWE HIGHSCORE!', W / 2, 24, COLORS.accent, 2, 'center');
    drawText(ctx, String(this.player.score), W / 2, 48, COLORS.text, 3, 'center');

    const n = this.nameEntry;
    for (let i = 0; i < 3; i++) {
      const x = W / 2 - 36 + i * 28;
      const active = i === n.pos;
      if (!active || Math.floor(this.time * 4) % 2 === 0) {
        drawText(ctx, String.fromCharCode(65 + n.letters[i]), x + 6, 88, active ? COLORS.accent : COLORS.text, 4);
      }
      ctx.fillStyle = active ? COLORS.accent : COLORS.dim;
      ctx.fillRect(x + 4, 112, 16, 2);
    }
    drawText(ctx, 'OMHOOG/OMLAAG: LETTER KIEZEN', W / 2, 140, COLORS.dim, 1, 'center');
    drawText(ctx, 'VUUR: VOLGENDE LETTER', W / 2, 150, COLORS.dim, 1, 'center');
  },
};

// Schaal het canvas zo groot mogelijk, in hele stappen zodat de pixels scherp blijven
function resize() {
  let scale = Math.min(innerWidth / W, innerHeight / H);
  if (scale >= 1) scale = Math.floor(scale);
  canvas.style.width = W * scale + 'px';
  canvas.style.height = H * scale + 'px';
}
addEventListener('resize', resize);
resize();

// Gameloop met vaste tijdstap: de game loopt op elke computer even snel
let lastTime = performance.now();
let accumulator = 0;
function frame(now) {
  accumulator += Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  while (accumulator >= STEP) {
    Input.update();
    Game.update(STEP);
    accumulator -= STEP;
  }
  Game.draw();
  requestAnimationFrame(frame);
}

Input.init();
Raycaster.init(ctx);
Highscores.load();
requestAnimationFrame(frame);

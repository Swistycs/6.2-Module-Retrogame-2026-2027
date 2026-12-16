// Hoofdbestand: game-states, de gameloop en het schalen van het scherm.
//
// States (schermen) van de game:
//   menu       hoofdmenu en alle submenu's (zie menu.js)
//   briefing   missietekst voor het begin van een deck
//   play       spelen
//   paused     pauzemenu over het spel heen
//   dying      je bent dood: het scherm kleurt rood
//   levelDone  deck gehaald: score-overzicht
//   gameover   alle levens op
//   victory    alle decks gehaald
//   enterName  initialen invullen voor de highscorelijst
// Het tekenen van de schermen buiten het spelen staat in screens.js.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;
ctx.imageSmoothingEnabled = false; // vergrote pixel-art scherp houden

const Game = {
  state: 'menu',
  difficulty: DIFFICULTIES[1],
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

  newGame(startDeck = 0) {
    this.player = new Player();
    // totalen over alle gehaalde decks, voor het eindscherm
    this.totals = { kills: 0, totalKills: 0, secrets: 0, totalSecrets: 0, time: 0, decks: 0 };
    // Begin je via "missie kiezen" op een later deck, dan krijg je de spullen
    // die je normaal onderweg had gevonden
    if (startDeck >= 1) {
      this.player.owned.rifle = true;
      this.player.weapon = 'rifle';
      this.player.ammo = Math.min(MAX_AMMO, this.player.ammo + startDeck * 20);
    }
    if (startDeck >= 3) {
      this.player.owned.rotor = true;
      this.player.weapon = 'rotor';
    }
    this.loadLevel(startDeck);
  },

  // briefing = eerst de missietekst laten zien (niet na doodgaan)
  loadLevel(index, briefing = true) {
    this.levelIndex = index;
    const data = LEVELS[index];
    this.level = new Level(data.map);
    this.player.placeAt(this.level.start.x, this.level.start.y);

    this.enemies = [];
    generalCount = index * 2; // zo heeft elk deck altijd dezelfde generaals
    this.items = [];
    this.projectiles = [];
    let common = 0; // geteld voor de makkelijkste moeilijkheid, die een deel overslaat
    for (const spawn of this.level.spawns) {
      if (ENEMY_TYPES[spawn.kind]) {
        if (spawn.kind === 'soldier' || spawn.kind === 'officer') {
          common++;
          if (this.difficulty.thin && common % this.difficulty.thin === 0) continue;
        }
        this.enemies.push(new Enemy(spawn.kind, spawn.x, spawn.y));
      } else {
        this.items.push(new Item(spawn.kind, spawn.x, spawn.y));
      }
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
    if (briefing) this.setState('briefing');
    else this.startLevel();
  },

  startLevel() {
    this.setState('play');
    this.message(LEVELS[this.levelIndex].name, 3);
    Sfx.startAmbient(this.levelIndex);
  },

  pause() {
    this.state = 'paused';
    Menu.index = 0;
    Sfx.stopAmbient();
  },

  resume() {
    this.state = 'play'; // geen setState: dan komt de fade-in niet opnieuw
    Sfx.startAmbient(this.levelIndex);
  },

  quitToMenu() {
    Sfx.stopAmbient();
    this.setState('menu');
    Menu.open('main');
  },

  message(text, time = 2) {
    this.msg = { text, time };
  },

  flashScreen(color, time) {
    this.flash = { color, time, max: time };
  },

  // De speler schiet (of steekt): raak de dichtstbijzijnde vijand in het midden van het beeld.
  // range = alleen raken binnen deze afstand (mes). Het mes maakt ook geen lawaai.
  playerShoot(damage, range = 0) {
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

    if (target && range && nearest > range) target = null; // mes: te ver weg

    if (target) {
      if (range) Sfx.stab();
      target.hurt(damage, this);
      const size = (VIEW_H / hit.depth) * target.def.scale;
      const floorY = VIEW_H / 2 + VIEW_H / (2 * hit.depth);
      Particles.spawn(hit.screenX, floorY - size * 0.45, 12, '#b01818', 50, 0.4);
    }

    // het geluid van een schot maakt vijanden in de buurt wakker, ook door muren heen
    if (range) return;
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
    // Gewone vijanden laten iets vallen: hun wapen als jij dat nog niet hebt, anders munitie
    if (enemy.def.drop !== null) {
      const weapon = enemy.carries && !this.player.owned[enemy.carries] ? enemy.carries : null;
      const drop = new Item(weapon || 'clip', enemy.x, enemy.y);
      drop.dropped = true;
      this.items.push(drop);
    }
    if (enemy.name) this.message(enemy.name + ' IS VERSLAGEN!', 3);
    if (enemy.type === 'boss') {
      this.message('GENERAL VON STAHL IS VERSLAGEN!', 4);
      this.flashScreen('#ffffff', 0.6);
      this.shake = 6;
    }
  },

  playerDied() {
    Sfx.die();
    Sfx.stopAmbient();
    this.setState('dying');
  },

  // De speler gebruikt de lift. Leeft de eindbaas nog, dan zit hij op slot.
  tryExit() {
    if (this.enemies.some((e) => e.type === 'boss' && e.alive)) {
      Sfx.locked();
      this.message('LIFT VERGRENDELD - VERSLA VON STAHL!', 2);
      return;
    }
    this.levelComplete();
  },

  levelComplete() {
    const s = this.stats;
    this.bonus = Math.max(0, Math.floor(LEVELS[this.levelIndex].par - s.time)) * 10;
    if (s.kills === s.totalKills) this.bonus += 1000;
    if (s.chips === s.totalChips) this.bonus += 1000;
    if (s.secrets === s.totalSecrets) this.bonus += 1000;
    this.player.score += this.bonus;
    const t = this.totals;
    t.kills += s.kills; t.totalKills += s.totalKills;
    t.secrets += s.secrets; t.totalSecrets += s.totalSecrets;
    t.time += s.time; t.decks++;
    Progress.unlock(this.levelIndex + 1); // volgend deck is nu ook te kiezen in het menu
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
      this.quitToMenu();
    }
  },

  // ---------------- update ----------------

  update(dt) {
    this.time += dt;
    this.stateTime += dt;
    const confirm = Input.pressed('start') || Input.pressed('fire');

    switch (this.state) {
      case 'menu':
        Menu.update(dt);
        break;

      case 'briefing':
        if (this.stateTime > 0.5 && confirm) this.startLevel();
        break;

      case 'play':
        this.updatePlay(dt);
        break;

      case 'paused':
        Menu.updatePause();
        if (Input.idleTime > 90) this.quitToMenu(); // speler is weggelopen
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
            this.loadLevel(this.levelIndex, false);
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
        if ((this.stateTime > 1.5 && confirm) || this.stateTime > 8) this.afterGame();
        break;

      case 'victory': // het einde duurt langer: eerst het filmpje, dan de totalen
        if ((this.stateTime > 4 && confirm) || this.stateTime > 25) this.afterGame();
        break;

      case 'enterName':
        this.updateNameEntry();
        break;
    }
  },

  updatePlay(dt) {
    this.stats.time += dt;
    if (Input.pressed('pause') || Input.pressed('start')) return this.pause();
    if (Input.pressed('map')) this.showMap = !this.showMap;

    this.player.update(dt, this);
    this.level.explore(this.player.x, this.player.y);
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
    if (Input.idleTime > 30) n.pos = 2; // niemand meer aan de kast: naam zo opslaan
    if (Input.pressed('up')) n.letters[n.pos] = (n.letters[n.pos] + 1) % 26;
    if (Input.pressed('down')) n.letters[n.pos] = (n.letters[n.pos] + 25) % 26;
    if (Input.pressed('left') && n.pos > 0) n.pos--;
    if (Input.pressed('right') || Input.pressed('fire') || Input.pressed('start') || Input.idleTime > 30) {
      n.pos++;
      Sfx.empty();
      if (n.pos === 3) {
        const name = n.letters.map((i) => String.fromCharCode(65 + i)).join('');
        Highscores.add(name, this.player.score, this.levelIndex + 1);
        Sfx.pickup();
        this.setState('menu');
        Menu.open('scores'); // meteen de highscorelijst laten zien
      }
    }
  },

  // ---------------- tekenen ----------------

  draw() {
    switch (this.state) {
      case 'menu': return Menu.draw();
      case 'briefing': return Screens.briefing(this);
      case 'paused':
        this.drawPlay();
        return Menu.drawPause();
      case 'enterName': return Screens.nameEntry(this);
      case 'gameover':
      case 'victory': return Screens.end(this);
      default: return this.drawPlay();
    }
  },

  // Het licht van een deck op dit moment: een vaste kleur, soms met een effect erbij
  lightFor(level) {
    const L = level.light;
    if (!L) return null;
    let { r, g, b } = L;
    if (L.alarm) {
      // alarm: groen en blauw zakken weg en komen terug, dus het beeld kleurt ritmisch rood
      const pulse = 0.75 + 0.25 * Math.sin(this.time * 4);
      g *= pulse;
      b *= pulse;
    }
    if (L.flicker && Math.sin(this.time * 13) * Math.sin(this.time * 7.3) > 0.9) {
      // haperende lampen: heel even een stuk donkerder
      r *= 0.6; g *= 0.6; b *= 0.6;
    }
    return { r, g, b };
  },

  drawPlay() {
    const sprites = [];
    for (const d of this.level.decor) {
      sprites.push({ x: d.x, y: d.y, tex: SPRITES[d.sprite], scale: d.scale, hang: d.hang, bright: d.hang });
    }
    for (const item of this.items) if (!item.taken) sprites.push(item.sprite());
    for (const e of this.enemies) sprites.push(e.sprite());
    for (const p of this.projectiles) sprites.push(p.sprite());

    Raycaster.render(ctx, this.player, this.level, sprites, this.lightFor(LEVELS[this.levelIndex]));
    Particles.draw(ctx);

    if (this.state === 'play' || this.state === 'paused' || this.state === 'levelDone') {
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

    // levensbalk van de eindbaas zodra hij je gezien heeft
    const boss = this.enemies.find((e) => e.type === 'boss' && e.alive && e.state !== 'idle');
    if (boss && this.state === 'play') Hud.drawBossBar(ctx, boss);

    if (this.state === 'levelDone') Screens.levelDone(this);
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
Progress.load();
try {
  Sfx.muted = localStorage.getItem('dead-station-muted') === '1';
} catch (e) {
  // geen opslag beschikbaar
}
requestAnimationFrame(frame);

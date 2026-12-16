// Vijanden (bewakers, generaals en generaal von Stahl) en hun kogels.
//
// Elke vijand heeft een "state" (toestand):
//   idle   = staat stil tot hij je ziet of hoort
//   chase  = komt op je af (rechtstreeks als hij je ziet, anders via pathfinding)
//   attack = richt; na een korte "windup" volgt het schot
//   dying  = zakt in elkaar (korte animatie)
//   dead   = ligt op de grond
// Na een treffer is hij heel even van slag (painTimer).

// Verzonnen Duitse namen voor de generaals. Elke generaal krijgt de volgende uit het rijtje.
const GENERAL_NAMES = ['VOGEL', 'RICHTER', 'ALBRECHT', 'LORENZ', 'BERGMANN', 'KRAUSE', 'HOFFMANN', 'SCHREIBER'];
let generalCount = 0;

const ENEMY_TYPES = {
  officer: { // snel, schiet vaak, weinig health
    hp: 30, speed: 2.1, scale: 0.95, score: 300,
    attack: 'shoot', range: 7, damage: [5, 9], cooldown: 0.8, windup: 0.25,
    keepDistance: 2, shots: 1,
  },
  soldier: { // de standaard vijand. Vanaf deck 2 heeft hij een geweer dat jij kunt buitmaken.
    hp: 40, speed: 1.3, scale: 0.95, score: 200, carries: 'rifle', carriesFrom: 1,
    attack: 'shoot', range: 8, damage: [6, 12], cooldown: 1.5, windup: 0.45,
    keepDistance: 3.5, shots: 1,
  },
  heavy: { // zwaar pantser, drie schoten tegelijk, slaat met zijn wapen als je te dichtbij komt
    hp: 260, speed: 0.9, scale: 1.1, score: 1000, carries: 'rotor', carriesFrom: 2, // rotorkanon vanaf deck 3
    attack: 'shoot', range: 9, damage: [10, 16], cooldown: 1.8, windup: 0.5,
    keepDistance: 0, shots: 3, meleeRange: 1.2, meleeDamage: [20, 30],
  },
  general: { // generaal (vanaf deck 4): taai, schiet twee kogels tegelijk, heeft een eigen naam
    hp: 90, speed: 1.5, scale: 1.0, score: 800,
    attack: 'shoot', range: 9, damage: [7, 12], cooldown: 1.1, windup: 0.35,
    keepDistance: 3, shots: 2,
  },
  boss: { // eindbaas van deck 5: generaal von Stahl. Schiet een brede waaier en voelt bijna geen pijn
    hp: 750, speed: 1.0, scale: 1.3, score: 5000, name: 'GENERAL VON STAHL',
    attack: 'shoot', range: 11, damage: [9, 15], cooldown: 1.3, windup: 0.45,
    keepDistance: 0, shots: 5, meleeRange: 1.5, meleeDamage: [25, 35], pain: 0, drop: null,
  },
};

class Enemy {
  constructor(type, x, y) {
    this.type = type;
    this.def = ENEMY_TYPES[type];
    this.x = x;
    this.y = y;
    this.hp = Math.round(this.def.hp * Game.difficulty.hp);
    this.maxHp = this.hp;
    // een generaal heeft een naam, die zie je als hij je ziet en als hij valt
    this.name = type === 'general' ? 'GENERAL ' + GENERAL_NAMES[generalCount++ % GENERAL_NAMES.length] : null;
    // Welk wapen draagt hij? Dat laat hij vallen als jij het nog niet hebt.
    this.carries = this.def.carries && Game.levelIndex >= this.def.carriesFrom ? this.def.carries : null;
    this.state = 'idle';
    this.attackTimer = 0;
    this.cooldown = rand(0.3, 1.2);
    this.painTimer = -1;  // < 0: niet van slag
    this.hitFlash = 0;    // sprite licht even wit op bij elke treffer
    this.fireFlash = 0;   // heel even het schietframe met mondingsvuur
    this.anim = rand(0, 1);
    this.next = null;     // volgende tegel op het pad naar de speler
    this.pathTimer = 0;
    this.stuck = 0;       // even pathfinding gebruiken als rechtdoor lopen niet lukt
    // de helft van de gewone soldaten loopt wat rond zolang ze je nog niet hebben gezien
    this.home = { x, y };
    this.patrols = (type === 'soldier' || type === 'officer') && Math.random() < 0.5;
    this.wander = null;
    this.wanderTimer = rand(1, 4);
  }

  get alive() {
    return this.state !== 'dead' && this.state !== 'dying';
  }

  alert() {
    if (this.state !== 'idle') return;
    this.state = 'chase';
    Sfx.alert(this.type);
    if (this.name) Game.message(this.name + ' HEEFT JE GEZIEN!', 2);
  }

  hurt(damage, game) {
    if (!this.alive) return;
    this.hp -= damage;
    this.hitFlash = 0.08;
    if (this.hp <= 0) {
      this.leaveDoorway(game.level);
      this.state = 'dying';
      this.deathTimer = 0;
      Sfx.enemyDie(this.type);
      game.onEnemyKilled(this);
      return;
    }
    // Pijn: even van slag. Hooguit eens per halve seconde, anders kun je een vijand
    // met een snel wapen eindeloos stil laten staan.
    if (this.painTimer < -0.5) {
      this.painTimer = this.def.pain ?? 0.18;
      // een treffer onderbreekt het richten, behalve bij de heavy en de baas
      if (this.state === 'attack' && this.type !== 'heavy' && this.type !== 'boss') this.state = 'chase';
    }
    this.alert();
    Sfx.enemyPain(this.type);

    // eindbaas: onder de helft van zijn health wordt hij woedend (fase 2)
    if (this.type === 'boss' && !this.enraged && this.hp < this.maxHp / 2) {
      this.enraged = true;
      this.def = { ...this.def, speed: 1.5, cooldown: 0.85, windup: 0.3, shots: 7 };
      game.message('VON STAHL WORDT WOEDEND!', 3);
      game.shake = 5;
      Sfx.alert('boss');
    }
  }

  // Sterft hij in een deuropening, dan valt hij net ervoor neer.
  // Anders zou het lijk in de dichte deur liggen (en zijn munitie ook).
  leaveDoorway(level) {
    const tx = Math.floor(this.x), ty = Math.floor(this.y);
    if (!isDoorTile(level.tile(tx, ty))) return;
    let best = null, bestDist = Infinity;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (level.tile(tx + dx, ty + dy) !== 0) continue;
      const d = Math.hypot(tx + dx + 0.5 - this.x, ty + dy + 0.5 - this.y);
      if (d < bestDist) { bestDist = d; best = { x: tx + dx + 0.5, y: ty + dy + 0.5 }; }
    }
    if (best) { this.x = best.x; this.y = best.y; }
  }

  update(dt, game) {
    this.hitFlash -= dt; // ook na de dood aftellen, anders blijft het lijk wit
    this.fireFlash -= dt;
    if (this.state === 'dying') {
      this.deathTimer += dt;
      if (this.deathTimer >= 0.45) this.state = 'dead';
      return;
    }
    if (!this.alive) return;
    const p = game.player, level = game.level, def = this.def;
    this.anim += dt;
    this.painTimer -= dt;
    this.cooldown -= dt;
    this.stuck -= dt;

    const d = Math.hypot(p.x - this.x, p.y - this.y);
    const sees = d < 14 && level.lineOfSight(this.x, this.y, p.x, p.y);

    if (this.state === 'idle') {
      if (sees && d < 10 * Game.difficulty.sight) this.alert();
      else if (this.patrols) this.patrol(dt, game);
      return;
    }
    if (this.painTimer > 0) return;

    if (this.state === 'attack') {
      this.attackTimer -= dt;
      if (this.attackTimer <= 0) {
        this.doAttack(game, d, sees);
        this.state = 'chase';
        this.cooldown = def.cooldown * rand(0.8, 1.3);
      }
      return;
    }

    // chase: aanvallen als dat kan
    const range = def.meleeRange && d < def.meleeRange ? def.meleeRange : def.range;
    if (sees && d < range && this.cooldown <= 0) {
      this.state = 'attack';
      this.attackTimer = def.windup;
      return;
    }

    // anders bewegen
    if (sees && this.stuck <= 0) {
      if (d < Math.max(0.8, def.keepDistance || 0)) return; // dichtbij genoeg
      this.moveToward(p.x, p.y, dt, level, game.enemies);
    } else {
      this.pathTimer -= dt;
      if (this.pathTimer <= 0 || !this.next) {
        this.next = level.nextStep(Math.floor(this.x), Math.floor(this.y), Math.floor(p.x), Math.floor(p.y));
        this.pathTimer = 0.25;
      }
      if (!this.next) return;
      if (isDoorTile(level.tile(this.next.x, this.next.y))) level.openDoor(this.next.x, this.next.y);
      this.moveToward(this.next.x + 0.5, this.next.y + 0.5, dt, level, game.enemies);
    }
  }

  // Rondlopen: af en toe een stukje naar een vrije tegel vlak bij zijn startplek
  patrol(dt, game) {
    const level = game.level;
    if (this.wander) {
      this.anim += dt;
      const dx = this.wander.x - this.x, dy = this.wander.y - this.y;
      if (Math.hypot(dx, dy) < 0.1) this.wander = null;
      else this.moveToward(this.wander.x, this.wander.y, dt * 0.4, level, game.enemies);
      return;
    }
    this.wanderTimer -= dt;
    if (this.wanderTimer > 0) return;
    this.wanderTimer = rand(2, 5);
    const tx = Math.floor(this.home.x) + randInt(-2, 2);
    const ty = Math.floor(this.home.y) + randInt(-2, 2);
    // alleen naar gewone vloer die hij in een rechte lijn kan halen
    if (level.tile(tx, ty) === 0 && level.passable(tx, ty) &&
        level.lineOfSight(this.x, this.y, tx + 0.5, ty + 0.5)) {
      this.wander = { x: tx + 0.5, y: ty + 0.5 };
    }
  }

  doAttack(game, d, sees) {
    const def = this.def, p = game.player;

    // aanval van dichtbij: slaan met het wapen
    if (def.meleeRange && d < def.meleeRange) {
      const reach = (def.meleeRange || def.range) + 0.35;
      const dmg = def.meleeDamage || def.damage;
      if (d < reach) {
        Sfx.melee();
        p.hurt(randInt(dmg[0], dmg[1]), game);
      }
      return;
    }

    // schieten: één of meer plasmaballen in een waaier
    if (!sees) return;
    const base = Math.atan2(p.y - this.y, p.x - this.x);
    for (let i = 0; i < def.shots; i++) {
      const angle = base + (i - (def.shots - 1) / 2) * 0.2 + rand(-0.04, 0.04);
      game.projectiles.push(new Projectile(this.x, this.y, angle, def.damage));
    }
    this.fireFlash = 0.12;
    Sfx.enemyShoot();
  }

  // Zou hij op (nx, ny) te dicht op een andere vijand staan? Weglopen van elkaar mag altijd.
  tooClose(nx, ny, others) {
    for (const e of others) {
      if (e === this || !e.alive) continue;
      const after = Math.hypot(e.x - nx, e.y - ny);
      if (after < 0.55 && after < Math.hypot(e.x - this.x, e.y - this.y)) return true;
    }
    return false;
  }

  moveToward(tx, ty, dt, level, others) {
    const dx = tx - this.x, dy = ty - this.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.05) {
      this.pathTimer = 0; // tegel bereikt: meteen de volgende stap zoeken
      return;
    }
    const step = this.def.speed * dt;
    const mx = (dx / len) * step, my = (dy / len) * step;
    const oldX = this.x, oldY = this.y;
    if (!blockedAt(this.x + mx, this.y, ENEMY_RADIUS, level) && !this.tooClose(this.x + mx, this.y, others)) this.x += mx;
    if (!blockedAt(this.x, this.y + my, ENEMY_RADIUS, level) && !this.tooClose(this.x, this.y + my, others)) this.y += my;
    if (Math.abs(this.x - oldX) + Math.abs(this.y - oldY) < step * 0.3) this.stuck = 0.6;
  }

  sprite() {
    const art = SPRITES[this.type];
    let tex = art.walk[0];
    if (this.state === 'dead') tex = art.dead;
    else if (this.state === 'dying') tex = art.dying[Math.min(1, Math.floor(this.deathTimer / 0.22))];
    else if (this.painTimer > 0) tex = art.pain;
    else if (this.fireFlash > 0) tex = art.fire;
    else if (this.state === 'attack') tex = art.attack;
    else if (this.state === 'chase' || this.wander) tex = art.walk[Math.floor(this.anim * 5) % 2];
    return { x: this.x, y: this.y, tex, scale: this.def.scale, tint: this.hitFlash > 0 };
  }
}

// Plasmabal van een vijand: vliegt rechtdoor tot hij een muur of de speler raakt
class Projectile {
  constructor(x, y, angle, damage) {
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * 5;
    this.vy = Math.sin(angle) * 5;
    this.damage = damage;
    this.alive = true;
  }

  update(dt, game) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (game.level.isSolid(this.x, this.y)) {
      this.alive = false;
      return;
    }
    const p = game.player;
    if (Math.hypot(p.x - this.x, p.y - this.y) < 0.35) {
      this.alive = false;
      p.hurt(randInt(this.damage[0], this.damage[1]), game);
    }
  }

  sprite() {
    return { x: this.x, y: this.y, tex: SPRITES.plasma, scale: 0.4, float: true, bright: true };
  }
}

// De speler: positie, kijkrichting, lopen, draaien, schieten en deuren openen.

// melee = steekwapen: geen munitie, alleen van dichtbij (range), en stil (maakt niemand wakker)
const WEAPONS = {
  knife: { name: 'MES', rate: 0.38, damage: [18, 32], auto: false, melee: true, range: 1.4 },
  pistol: { name: 'PISTOOL', rate: 0.32, damage: [16, 26], auto: false }, // één schot per druk
  rifle: { name: 'GEWEER', rate: 0.11, damage: [10, 16], auto: true },    // knop ingedrukt houden
  rotor: { name: 'ROTOR', rate: 0.065, damage: [11, 17], auto: true },    // draaiende lopen, heel snel
};
// volgorde bij wisselen, van zwak naar sterk
const WEAPON_ORDER = ['knife', 'pistol', 'rifle', 'rotor'];

class Player {
  constructor() {
    this.score = 0;
    this.lives = START_LIVES;
    this.resetLoadout();
    this.placeAt(1.5, 1.5);
  }

  // Wat je hebt bij de start (en na doodgaan)
  resetLoadout() {
    this.health = 100;
    this.ammo = Math.round(START_AMMO * Game.difficulty.ammo);
    this.owned = { knife: true, pistol: true, rifle: false, rotor: false };
    this.weapon = 'pistol';
  }

  // Het sterkste wapen dat je hebt en waar je munitie voor hebt (anders het mes)
  bestWeapon() {
    if (this.ammo <= 0) return 'knife';
    for (let i = WEAPON_ORDER.length - 1; i > 0; i--) if (this.owned[WEAPON_ORDER[i]]) return WEAPON_ORDER[i];
    return 'pistol';
  }

  // Volgende wapen dat je hebt (zonder munitie sla je de geweren over)
  nextWeapon() {
    let i = WEAPON_ORDER.indexOf(this.weapon);
    for (let n = 0; n < WEAPON_ORDER.length; n++) {
      i = (i + 1) % WEAPON_ORDER.length;
      const w = WEAPON_ORDER[i];
      if (this.owned[w] && (w === 'knife' || this.ammo > 0)) return w;
    }
    return this.weapon;
  }

  // Zet de speler aan het begin van een level
  placeAt(x, y) {
    this.x = x;
    this.y = y;
    // kijkrichting (vector) en camera-vlak (staat er altijd haaks op)
    this.dirX = 1;
    this.dirY = 0;
    this.planeX = 0;
    this.planeY = FOV_PLANE;
    this.keys = {};
    this.bob = 0;        // wiebelen van het wapen tijdens lopen
    this.fireTimer = 0;  // tijd tot je weer kunt schieten
    this.flash = 0;      // mondingsvuur zichtbaar
    this.hurtTimer = 0;  // gezichtje trekt een pijnlijk gezicht
    this.stab = 0;       // steekbeweging van het mes
    this.turnHold = 0;   // hoe lang je al dezelfde kant op draait
    this.turnDir = 0;
  }

  rotate(angle) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const dx = this.dirX, px = this.planeX;
    this.dirX = dx * cos - this.dirY * sin;
    this.dirY = dx * sin + this.dirY * cos;
    this.planeX = px * cos - this.planeY * sin;
    this.planeY = px * sin + this.planeY * cos;
  }

  update(dt, game) {
    const level = game.level;
    const s = Input.state;

    // Met Alt ingedrukt worden links/rechts zijwaarts lopen in plaats van draaien
    const turn = s.strafe ? 0 : s.ax;
    let strafe = (s.strafeRight ? 1 : 0) - (s.strafeLeft ? 1 : 0);
    if (s.strafe) strafe += s.ax;
    strafe = clamp(strafe, -1, 1);
    const speed = s.run ? 1.6 : 1; // Shift = rennen (lopen en draaien gaan sneller)

    // draaien: begint langzaam en trekt dan op naar de topsnelheid.
    // Zo kun je met een korte tik precies richten en met vasthouden snel omdraaien.
    if (turn === 0 || Math.sign(turn) !== this.turnDir) this.turnHold = 0;
    this.turnDir = Math.sign(turn);
    this.turnHold += dt;
    const ramp = Math.min(1, 0.3 + this.turnHold * 2); // 30% -> 100% in ongeveer 0,35 seconde
    this.rotate(turn * TURN_SPEED * ramp * speed * dt);

    // vooruit/achteruit (joystick omhoog = vooruit) en zijwaarts
    const forward = -s.ay;
    const sideX = this.planeX / FOV_PLANE, sideY = this.planeY / FOV_PLANE;
    const mx = (this.dirX * forward + sideX * strafe) * MOVE_SPEED * speed * dt;
    const my = (this.dirY * forward + sideY * strafe) * MOVE_SPEED * speed * dt;

    // x en y apart controleren: zo glijd je langs muren in plaats van vast te plakken
    if (!blockedAt(this.x + mx, this.y, PLAYER_RADIUS, level)) this.x += mx;
    if (!blockedAt(this.x, this.y + my, PLAYER_RADIUS, level)) this.y += my;
    if (mx || my) this.bob += dt * 10;

    this.fireTimer -= dt;
    this.flash -= dt;
    this.hurtTimer -= dt;
    this.stab -= dt;

    // wapen kiezen met 1-4, of doorwisselen met C
    let next = null;
    WEAPON_ORDER.forEach((w, i) => {
      if (Input.pressed('weapon' + (i + 1)) && this.owned[w] && (w === 'knife' || this.ammo > 0)) next = w;
    });
    if (Input.pressed('weapon')) next = this.nextWeapon();
    if (next) {
      if (next !== this.weapon) {
        this.weapon = next;
        this.fireTimer = 0.2; // even tijd om het wapen te pakken
        Sfx.empty();
        game.message(WEAPONS[next].name, 1);
      }
    }

    // aanvallen
    const weapon = WEAPONS[this.weapon];
    const trigger = weapon.auto ? Input.down('fire') : Input.pressed('fire');
    if (trigger && this.fireTimer <= 0) {
      const damage = randInt(weapon.damage[0], weapon.damage[1]);
      if (weapon.melee) {
        this.fireTimer = weapon.rate;
        this.stab = 0.2;
        Sfx.swing();
        game.playerShoot(damage, weapon.range);
      } else if (this.ammo > 0) {
        this.ammo--;
        this.fireTimer = weapon.rate;
        this.flash = 0.06;
        if (this.weapon === 'rotor') Sfx.rotor();
        else if (this.weapon === 'rifle') Sfx.rifle();
        else Sfx.shoot();
        game.shake = this.weapon === 'rotor' ? 1 : 2;
        game.playerShoot(damage);
        if (this.ammo === 0) {
          // munitie op: automatisch naar het mes
          this.weapon = 'knife';
          this.fireTimer = 0.3;
          game.message('MUNITIE OP - MES', 1.5);
        }
      }
    }

    // gebruiken: kijk naar de tegel recht voor je (deur of uitgang)
    if (Input.pressed('use')) {
      const tx = Math.floor(this.x + this.dirX * 0.9);
      const ty = Math.floor(this.y + this.dirY * 0.9);
      const result = level.use(tx, ty, this);
      if (result === 'locked') game.message('RODE SLEUTELKAART NODIG', 2);
      if (result === 'secret') game.foundSecret();
      if (result === 'exit') game.tryExit();
    }
  }

  hurt(damage, game) {
    if (game.state !== 'play') return;
    damage = Math.max(1, Math.round(damage * game.difficulty.damage)); // moeilijkheid
    this.health = Math.max(0, this.health - damage);
    this.hurtTimer = 0.4;
    game.flashScreen('#ff0000', 0.35);
    game.shake = 3;
    Sfx.hurt();
    if (this.health <= 0) game.playerDied();
  }
}

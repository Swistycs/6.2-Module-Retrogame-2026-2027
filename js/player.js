// De speler: positie, kijkrichting, lopen, draaien, schieten en deuren openen.

const WEAPONS = {
  pistol: { rate: 0.32, damage: [14, 24], auto: false }, // één schot per druk
  rifle: { rate: 0.11, damage: [10, 16], auto: true },   // knop ingedrukt houden
};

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
    this.hasRifle = false;
    this.weapon = 'pistol';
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

    // draaien
    this.rotate(s.ax * TURN_SPEED * dt);

    // vooruit/achteruit (joystick omhoog = vooruit) en zijwaarts
    const forward = -s.ay;
    const strafe = (s.strafeRight ? 1 : 0) - (s.strafeLeft ? 1 : 0);
    const sideX = this.planeX / FOV_PLANE, sideY = this.planeY / FOV_PLANE;
    const mx = (this.dirX * forward + sideX * strafe) * MOVE_SPEED * dt;
    const my = (this.dirY * forward + sideY * strafe) * MOVE_SPEED * dt;

    // x en y apart controleren: zo glijd je langs muren in plaats van vast te plakken
    if (!blockedAt(this.x + mx, this.y, PLAYER_RADIUS, level)) this.x += mx;
    if (!blockedAt(this.x, this.y + my, PLAYER_RADIUS, level)) this.y += my;
    if (mx || my) this.bob += dt * 10;

    this.fireTimer -= dt;
    this.flash -= dt;
    this.hurtTimer -= dt;

    // wapen wisselen
    if (Input.pressed('weapon') && this.hasRifle) {
      this.weapon = this.weapon === 'rifle' ? 'pistol' : 'rifle';
      Sfx.empty();
    }

    // schieten
    const weapon = WEAPONS[this.weapon];
    const trigger = weapon.auto ? Input.down('fire') : Input.pressed('fire');
    if (trigger && this.fireTimer <= 0) {
      if (this.ammo > 0) {
        this.ammo--;
        this.fireTimer = weapon.rate;
        this.flash = 0.06;
        if (this.weapon === 'rifle') Sfx.rifle();
        else Sfx.shoot();
        game.shake = 2;
        game.playerShoot(randInt(weapon.damage[0], weapon.damage[1]));
      } else if (Input.pressed('fire')) {
        Sfx.empty();
        game.message('GEEN MUNITIE', 1);
      }
    }

    // gebruiken: kijk naar de tegel recht voor je (deur of uitgang)
    if (Input.pressed('use')) {
      const tx = Math.floor(this.x + this.dirX * 0.9);
      const ty = Math.floor(this.y + this.dirY * 0.9);
      const result = level.use(tx, ty, this);
      if (result === 'locked') game.message('RODE SLEUTELKAART NODIG', 2);
      if (result === 'secret') game.foundSecret();
      if (result === 'exit') game.levelComplete();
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

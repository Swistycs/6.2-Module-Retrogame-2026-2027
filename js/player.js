// De speler: positie, kijkrichting, lopen, draaien, schieten en deuren openen.
class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    // kijkrichting (vector) en camera-vlak (staat er altijd haaks op)
    this.dirX = 1;
    this.dirY = 0;
    this.planeX = 0;
    this.planeY = FOV_PLANE;

    this.health = 100;
    this.ammo = 16;
    this.score = 0;
    this.lives = 3;

    this.bob = 0;        // wiebelen van het wapen tijdens lopen
    this.fireTimer = 0;  // tijd tot je weer kunt schieten
    this.flash = 0;      // mondingsvuur zichtbaar
  }

  rotate(angle) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const dx = this.dirX, px = this.planeX;
    this.dirX = dx * cos - this.dirY * sin;
    this.dirY = dx * sin + this.dirY * cos;
    this.planeX = px * cos - this.planeY * sin;
    this.planeY = px * sin + this.planeY * cos;
  }

  // Botst de speler (een vierkantje van PLAYER_RADIUS) op (x, y) ergens tegenaan?
  blocked(x, y, level) {
    const r = PLAYER_RADIUS;
    return level.isSolid(x - r, y - r) || level.isSolid(x + r, y - r) ||
           level.isSolid(x - r, y + r) || level.isSolid(x + r, y + r);
  }

  update(dt, level) {
    const s = Input.state;

    // draaien
    this.rotate(s.ax * TURN_SPEED * dt);

    // vooruit/achteruit (joystick omhoog = vooruit) en zijwaarts
    const forward = -s.ay;
    const strafe = (s.strafeRight ? 1 : 0) - (s.strafeLeft ? 1 : 0);
    const sideX = this.planeX / FOV_PLANE, sideY = this.planeY / FOV_PLANE;
    let mx = (this.dirX * forward + sideX * strafe) * MOVE_SPEED * dt;
    let my = (this.dirY * forward + sideY * strafe) * MOVE_SPEED * dt;

    // x en y apart controleren: zo glijd je langs muren in plaats van vast te plakken
    if (!this.blocked(this.x + mx, this.y, level)) this.x += mx;
    if (!this.blocked(this.x, this.y + my, level)) this.y += my;

    if (mx || my) this.bob += dt * 10;

    // schieten
    this.fireTimer -= dt;
    this.flash -= dt;
    if (Input.pressed('fire') && this.fireTimer <= 0) {
      if (this.ammo > 0) {
        this.ammo--;
        this.fireTimer = 0.3;
        this.flash = 0.07;
        Sfx.shoot();
        Game.shake = 2;
      } else {
        Sfx.empty();
      }
    }

    // deur openen: kijk naar de tegel recht voor je
    if (Input.pressed('use')) {
      const tx = Math.floor(this.x + this.dirX * 0.9);
      const ty = Math.floor(this.y + this.dirY * 0.9);
      level.use(tx, ty);
    }
  }
}

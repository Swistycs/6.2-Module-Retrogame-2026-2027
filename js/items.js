// Spullen die op de grond liggen. Loop eroverheen om ze op te pakken.
class Item {
  constructor(kind, x, y) {
    this.kind = kind; // 'ammo', 'medkit', 'key', 'chip', 'rifle' of 'life'
    this.x = x;
    this.y = y;
    this.taken = false;
  }

  // Probeert het item op te pakken. Niet als je het niet nodig hebt (volle health of munitie).
  tryPickup(game) {
    const p = game.player;
    switch (this.kind) {
      case 'ammo':
        if (p.ammo >= MAX_AMMO) return;
        const extra = Math.round(8 * game.difficulty.ammo);
        p.ammo = Math.min(MAX_AMMO, p.ammo + extra);
        game.message('MUNITIE +' + extra);
        break;
      case 'medkit':
        if (p.health >= 100) return;
        p.health = Math.min(100, p.health + 25);
        game.message('MEDKIT +25');
        break;
      case 'key':
        p.keys.red = true;
        game.message('RODE SLEUTELKAART');
        break;
      case 'chip':
        p.score += 250;
        game.stats.chips++;
        game.message('DATACHIP +250');
        break;
      case 'rifle':
        p.hasRifle = true;
        p.weapon = 'rifle';
        p.ammo = Math.min(MAX_AMMO, p.ammo + 20);
        game.message('PLASMAGEWEER!');
        break;
      case 'life':
        p.lives++;
        p.health = 100;
        game.message('EXTRA LEVEN');
        break;
    }
    this.taken = true;
    if (this.kind === 'key') Sfx.key();
    else Sfx.pickup();
    game.flashScreen('#ffd23f', 0.25);
  }

  sprite() {
    return { x: this.x, y: this.y, tex: SPRITES[this.kind], scale: 0.5 };
  }
}

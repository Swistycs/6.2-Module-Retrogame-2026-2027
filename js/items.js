// Spullen die op de grond liggen. Loop eroverheen om ze op te pakken.
class Item {
  constructor(kind, x, y) {
    this.kind = kind; // 'ammo', 'clip', 'medkit', 'key', 'chip', 'rifle', 'rotor' of 'life'
    this.x = x;
    this.y = y;
    this.taken = false;
  }

  // Probeert het item op te pakken. Niet als je het niet nodig hebt (volle health of munitie).
  tryPickup(game) {
    const p = game.player;
    switch (this.kind) {
      case 'ammo':
      case 'clip': { // clip = klein beetje munitie dat een vijand laat vallen
        if (p.ammo >= MAX_AMMO) return;
        const extra = Math.max(1, Math.round((this.kind === 'clip' ? 4 : 8) * game.difficulty.ammo));
        p.ammo = Math.min(MAX_AMMO, p.ammo + extra);
        if (p.weapon === 'knife') p.weapon = p.bestWeapon(); // weer munitie: geweer terug
        game.message('MUNITIE +' + extra);
        break;
      }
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
      // wapens: van de grond (veel munitie erbij) of buitgemaakt van een vijand (een beetje)
      case 'rifle':
        p.owned.rifle = true;
        p.ammo = Math.min(MAX_AMMO, p.ammo + (this.dropped ? 8 : 20));
        if (!p.owned.rotor) p.weapon = 'rifle';
        game.message(this.dropped ? 'GEWEER BUITGEMAAKT! (3)' : 'PLASMAGEWEER! (3)', 2);
        break;
      case 'rotor':
        p.owned.rotor = true;
        p.weapon = 'rotor';
        p.ammo = Math.min(MAX_AMMO, p.ammo + (this.dropped ? 12 : 30));
        game.message(this.dropped ? 'ROTORKANON BUITGEMAAKT! (4)' : 'ROTORKANON! (4)', 3);
        break;
      case 'life':
        p.lives++;
        p.health = 100;
        game.message('EXTRA LEVEN');
        break;
    }
    this.taken = true;
    if (this.kind === 'key') Sfx.key();
    else Sfx.pickup(this.kind);
    game.flashScreen('#ffd23f', 0.25);
  }

  sprite() {
    if (this.kind === 'clip') return { x: this.x, y: this.y, tex: SPRITES.ammo, scale: 0.38 };
    return { x: this.x, y: this.y, tex: SPRITES[this.kind], scale: 0.5 };
  }
}

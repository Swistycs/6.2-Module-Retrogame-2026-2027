// Levels worden getekend als tekst. Elk teken is één tegel:
//   .  = vloer          P = startpositie speler (kijkt naar rechts)
//   #  = metaal         H = waarschuwingsstrepen
//   C  = computer       B = bloed
//   D  = schuifdeur (moet tussen twee muren staan)
const LEVEL_1 = [
  '########################',
  '#......#.........#.....#',
  '#..P...#.........#.....#',
  '#......D.........D.....#',
  '#......#.........#.....#',
  '##H#D###CCC.CCC###..####',
  '#......#.........#.....#',
  '#......#.........B.....#',
  '#......#....#....#.....#',
  '#......D....#....D.....#',
  '#......#....#....#.....#',
  '##H###D####.#######D####',
  '#........B..#..........#',
  '#...........D..........#',
  '#........B..#..........#',
  '########################',
];

const TILE_CODES = { '.': 0, P: 0, '#': 1, H: 2, C: 3, B: 4, D: 9 };
const DOOR = 9;

class Level {
  constructor(rows) {
    this.height = rows.length;
    this.width = rows[0].length;
    this.grid = [];
    this.doors = {};
    this.start = { x: 1.5, y: 1.5 };

    for (let y = 0; y < this.height; y++) {
      this.grid.push([]);
      for (let x = 0; x < this.width; x++) {
        const ch = rows[y][x];
        this.grid[y].push(TILE_CODES[ch] ?? 0);
        if (ch === 'P') this.start = { x: x + 0.5, y: y + 0.5 };
        if (ch === 'D') this.doors[x + ',' + y] = { x, y, open: 0, target: 0, timer: 0 };
      }
    }

    // Een deur met muren boven en onder staat "verticaal" (je loopt er van links naar rechts doorheen)
    for (const key in this.doors) {
      const d = this.doors[key];
      d.vertical = this.isWall(d.x, d.y - 1) && this.isWall(d.x, d.y + 1);
    }
  }

  tile(x, y) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return 1;
    return this.grid[y][x];
  }

  isWall(x, y) {
    const t = this.tile(x, y);
    return t !== 0 && t !== DOOR;
  }

  door(x, y) {
    return this.doors[x + ',' + y];
  }

  // Kan de speler op deze plek staan?
  isSolid(x, y) {
    const tx = Math.floor(x), ty = Math.floor(y);
    const t = this.tile(tx, ty);
    if (t === 0) return false;
    if (t === DOOR) return this.door(tx, ty).open < 0.9;
    return true;
  }

  // Speler drukt op "gebruiken" bij tegel (x, y)
  use(x, y) {
    const d = this.door(x, y);
    if (!d) return false;
    d.target = d.target ? 0 : 1;
    d.timer = DOOR_OPEN_TIME;
    Sfx.door();
    return true;
  }

  update(dt, player) {
    for (const key in this.doors) {
      const d = this.doors[key];
      // schuif richting het doel
      if (d.open < d.target) d.open = Math.min(d.target, d.open + DOOR_SPEED * dt);
      if (d.open > d.target) d.open = Math.max(d.target, d.open - DOOR_SPEED * dt);

      // na een tijdje vanzelf weer dicht, maar niet als de speler in de deuropening staat
      if (d.target === 1 && d.open === 1) {
        d.timer -= dt;
        const blocked = Math.abs(player.x - (d.x + 0.5)) < 0.5 + PLAYER_RADIUS &&
                        Math.abs(player.y - (d.y + 0.5)) < 0.5 + PLAYER_RADIUS;
        if (d.timer <= 0 && !blocked) {
          d.target = 0;
          Sfx.door();
        }
      }
    }
  }
}

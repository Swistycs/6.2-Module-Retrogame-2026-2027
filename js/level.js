// Een level: het grid met muren, de deuren, en waar vijanden en spullen beginnen.

// Tegelcodes in het grid (0 = vloer, de rest is een muur of deur)
const EXIT = 5;
const DOOR = 9;
const RED_DOOR = 10;
const SECRET = 11; // ziet eruit als een muur, maar schuift open als je hem gebruikt
const isDoorTile = (t) => t === DOOR || t === RED_DOOR || t === SECRET;

// Tekens in de level-tekst. Zie levels.js voor de uitleg.
const TILE_CODES = {
  '#': 1, H: 2, C: 3, B: 4, E: EXIT, V: 6, I: 7, W: 8,
  D: DOOR, R: RED_DOOR, S: SECRET, L: 12, K: 13,
};

// Decoratie: staat in de wereld maar doet verder niets.
// solid = je kunt er niet doorheen lopen (de hele tegel is dan geblokkeerd), hang = hangt aan het plafond
const DECOR_CODES = {
  o: { sprite: 'lamp', solid: false, hang: true, scale: 0.6 },
  u: { sprite: 'barrel', solid: true, scale: 0.7 },
  p: { sprite: 'plant', solid: true, scale: 0.8 },
  x: { sprite: 'crate', solid: true, scale: 0.75 },
};
const SPAWN_CODES = {
  c: 'officer', g: 'soldier', b: 'heavy', d: 'general', X: 'boss',
  a: 'ammo', h: 'medkit', k: 'key', $: 'chip', r: 'rifle', l: 'life', m: 'rotor',
};

class Level {
  constructor(rows) {
    this.height = rows.length;
    this.width = rows[0].length;
    this.grid = [];
    this.doors = {};
    this.spawns = [];
    this.decor = [];
    this.blockers = new Set(); // tegels met een vat, plant of krat erop
    this.explored = new Set(); // tegels waar de speler vlakbij is geweest (voor de kaart)
    this.start = { x: 1.5, y: 1.5 };

    for (let y = 0; y < this.height; y++) {
      this.grid.push([]);
      for (let x = 0; x < this.width; x++) {
        const ch = rows[y][x];
        const tile = TILE_CODES[ch] ?? 0;
        this.grid[y].push(tile);
        if (ch === 'P') this.start = { x: x + 0.5, y: y + 0.5 };
        if (SPAWN_CODES[ch]) this.spawns.push({ kind: SPAWN_CODES[ch], x: x + 0.5, y: y + 0.5 });
        if (DECOR_CODES[ch]) {
          this.decor.push({ ...DECOR_CODES[ch], x: x + 0.5, y: y + 0.5 });
          if (DECOR_CODES[ch].solid) this.blockers.add(x + ',' + y);
        }
        if (isDoorTile(tile)) {
          this.doors[x + ',' + y] = {
            x, y, open: 0, target: 0, timer: 0,
            locked: tile === RED_DOOR,
            secret: tile === SECRET,
          };
        }
      }
    }

    // Een deur met muren boven en onder staat "verticaal" (je loopt er van links naar rechts doorheen)
    for (const key in this.doors) {
      const d = this.doors[key];
      d.vertical = this.isWall(d.x, d.y - 1) && this.isWall(d.x, d.y + 1);
    }
    this.totalSecrets = Object.values(this.doors).filter((d) => d.secret).length;
  }

  // Alles binnen 3 tegels van de speler komt op de kaart
  explore(px, py) {
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) this.explored.add(Math.floor(px) + dx + ',' + (Math.floor(py) + dy));
    }
  }

  tile(x, y) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return 1;
    return this.grid[y][x];
  }

  isWall(x, y) {
    const t = this.tile(x, y);
    return t !== 0 && !isDoorTile(t);
  }

  door(x, y) {
    return this.doors[x + ',' + y];
  }

  // Is dit punt (in tegels, met komma's) massief? Deuren pas niet meer als ze bijna open zijn.
  isSolid(x, y) {
    const tx = Math.floor(x), ty = Math.floor(y);
    const t = this.tile(tx, ty);
    if (t === 0) return false;
    if (isDoorTile(t)) return this.door(tx, ty).open < 0.9;
    return true;
  }

  // De speler drukt op "gebruiken" bij tegel (x, y)
  use(x, y, player) {
    if (this.tile(x, y) === EXIT) return 'exit';
    const d = this.door(x, y);
    if (!d) return null;
    if (d.secret) {
      if (d.target === 1) return null;
      d.target = 1; // blijft voor altijd open
      Sfx.secret();
      return 'secret';
    }
    if (d.locked) {
      if (!player.keys.red) {
        Sfx.locked();
        return 'locked';
      }
      d.locked = false; // met de sleutel blijft hij voortaan open te maken
    }
    if (d.target === 0) Sfx.door();
    d.target = 1;
    d.timer = DOOR_OPEN_TIME;
    return 'door';
  }

  // Vijanden kunnen gewone deuren openen, maar geen deuren op slot
  openDoor(x, y) {
    const d = this.door(x, y);
    if (!d || d.locked || d.secret || d.target === 1) return;
    d.target = 1;
    d.timer = DOOR_OPEN_TIME;
    Sfx.door();
  }

  // actors = iedereen die in een deuropening kan staan (speler en vijanden)
  update(dt, actors) {
    for (const key in this.doors) {
      const d = this.doors[key];
      if (d.open < d.target) d.open = Math.min(d.target, d.open + DOOR_SPEED * dt);
      if (d.open > d.target) d.open = Math.max(d.target, d.open - DOOR_SPEED * dt);

      // na een tijdje vanzelf weer dicht, maar niet als er iemand in de deuropening staat
      if (d.target === 1 && d.open === 1 && !d.secret) {
        d.timer -= dt;
        const blocked = actors.some((a) =>
          Math.abs(a.x - (d.x + 0.5)) < 0.5 + PLAYER_RADIUS &&
          Math.abs(a.y - (d.y + 0.5)) < 0.5 + PLAYER_RADIUS);
        if (d.timer <= 0 && !blocked) {
          d.target = 0;
          Sfx.door();
        }
      }
    }
  }

  // Kun je in een rechte lijn van a naar b kijken?
  // We lopen tegel voor tegel langs de lijn, met hetzelfde DDA-idee als de raycaster.
  // Zo slaan we nooit een tegel over, ook niet een klein hoekje van een muur.
  lineOfSight(ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    let x = Math.floor(ax), y = Math.floor(ay);
    const endX = Math.floor(bx), endY = Math.floor(by);
    const stepX = dx < 0 ? -1 : 1, stepY = dy < 0 ? -1 : 1;
    // t loopt van 0 (bij a) tot 1 (bij b); deltaX = hoeveel t één hele tegel in x-richting kost
    const deltaX = Math.abs(1 / dx), deltaY = Math.abs(1 / dy);
    let sideX = (dx < 0 ? ax - x : x + 1 - ax) * deltaX;
    let sideY = (dy < 0 ? ay - y : y + 1 - ay) * deltaY;
    while (x !== endX || y !== endY) {
      if (sideX < sideY) { x += stepX; sideX += deltaX; }
      else { y += stepY; sideY += deltaY; }
      if (Math.min(sideX - deltaX, sideY - deltaY) > 1) break; // voorbij punt b
      if (this.blocksSight(x, y)) return false;
    }
    return true;
  }

  // Muren en (bijna) dichte deuren houden het zicht tegen
  blocksSight(x, y) {
    const t = this.tile(x, y);
    if (t === 0) return false;
    if (isDoorTile(t)) return this.door(x, y).open < 0.9;
    return true;
  }

  // Kan een vijand over deze tegel lopen? (deuren die niet op slot zitten gaan vanzelf open)
  passable(x, y) {
    if (this.blockers.has(x + ',' + y)) return false;
    const t = this.tile(x, y);
    if (t === 0) return true;
    if (isDoorTile(t)) {
      const d = this.door(x, y);
      return d.secret ? d.open >= 1 : !d.locked; // vijanden kennen de geheime panelen niet
    }
    return false;
  }

  // Pathfinding met breadth-first search (BFS):
  // zoek vanaf de vijand tegel voor tegel naar buiten tot we de speler vinden,
  // loop dan het pad terug en geef de eerste stap.
  nextStep(fromX, fromY, toX, toY) {
    const w = this.width;
    const start = fromY * w + fromX;
    const goal = toY * w + toX;
    if (start === goal) return null;

    const cameFrom = new Int32Array(w * this.height).fill(-1);
    cameFrom[start] = start;
    const queue = [start];
    for (let i = 0; i < queue.length; i++) {
      const cur = queue[i];
      if (cur === goal) break;
      const cx = cur % w, cy = Math.floor(cur / w);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        const n = ny * w + nx;
        if (!this.passable(nx, ny) || cameFrom[n] !== -1) continue;
        cameFrom[n] = cur;
        queue.push(n);
      }
    }
    if (cameFrom[goal] === -1) return null; // geen pad gevonden

    let step = goal;
    while (cameFrom[step] !== start) step = cameFrom[step];
    return { x: step % w, y: Math.floor(step / w) };
  }
}

// Botst een rondje met straal r op positie (x, y) ergens tegenaan? (we checken de 4 hoeken)
// Kogels vliegen over de decoratie heen, maar lopen kan er niet doorheen
function blockedAt(x, y, r, level) {
  for (const [cx, cy] of [[x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r]]) {
    if (level.blockers.has(Math.floor(cx) + ',' + Math.floor(cy))) return true;
  }
  return level.isSolid(x - r, y - r) || level.isSolid(x + r, y - r) ||
         level.isSolid(x - r, y + r) || level.isSolid(x + r, y + r);
}

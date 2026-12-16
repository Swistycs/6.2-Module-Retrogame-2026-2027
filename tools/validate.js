// Controleert alle levels en sprites zonder de browser te openen.
// Gebruik (in de map van het project):   node tools/validate.js
//
// Per deck wordt gecontroleerd:
//   - alle rijen even lang en de rand helemaal dicht
//   - elke deur staat tussen twee muren
//   - de sleutelkaart is te halen zonder door de rode deur
//   - de uitgang is alleen te halen via de rode deur
//   - alle vijanden en spullen zijn bereikbaar (vaten, planten en kratten tellen als muur)
// Bij een fout stopt het script met exitcode 1.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const spriteErrors = [];

// De game-bestanden draaien in een "nep-browser" zonder scherm of geluid
const sandbox = {
  console: { error: (msg) => spriteErrors.push(msg), log: console.log },
  Sfx: new Proxy({}, { get: () => () => {} }),
};
vm.createContext(sandbox);
for (const file of ['config', 'textures', 'sprites', 'level', 'levels']) {
  const code = fs.readFileSync(path.join(root, 'js', file + '.js'), 'utf8');
  vm.runInContext(code, sandbox, { filename: file });
}
const { LEVELS, Level, DOOR, SECRET, RED_DOOR, EXIT } = vm.runInContext(
  '({ LEVELS, Level, DOOR, SECRET, RED_DOOR, EXIT })', sandbox);

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
let failed = false;

for (const data of LEVELS) {
  const problems = [];
  const lv = new Level(data.map);

  // 1. rijen en rand
  data.map.forEach((row, y) => {
    if (row.length !== lv.width) problems.push(`rij ${y} is ${row.length} lang in plaats van ${lv.width}`);
  });
  for (let x = 0; x < lv.width; x++) {
    for (const y of [0, lv.height - 1]) if (lv.tile(x, y) === 0) problems.push(`gat in de rand op ${x},${y}`);
  }
  for (let y = 0; y < lv.height; y++) {
    for (const x of [0, lv.width - 1]) if (lv.tile(x, y) === 0) problems.push(`gat in de rand op ${x},${y}`);
  }

  // 2. deuren tussen twee muren, met vloer aan beide kanten
  for (const key in lv.doors) {
    const d = lv.doors[key];
    const ok = d.vertical
      ? lv.tile(d.x - 1, d.y) === 0 && lv.tile(d.x + 1, d.y) === 0
      : lv.isWall(d.x - 1, d.y) && lv.isWall(d.x + 1, d.y) && lv.tile(d.x, d.y - 1) === 0 && lv.tile(d.x, d.y + 1) === 0;
    if (!ok) problems.push(`deur op ${key} staat niet tussen twee muren`);
  }

  // 3. bereikbaarheid: "flood fill" vanaf de start (wel of niet door de rode deur)
  const reachable = (throughRedDoor) => {
    const start = Math.floor(lv.start.x) + ',' + Math.floor(lv.start.y);
    const seen = new Set([start]);
    const queue = [[Math.floor(lv.start.x), Math.floor(lv.start.y)]];
    while (queue.length) {
      const [x, y] = queue.shift();
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy, key = nx + ',' + ny, t = lv.tile(nx, ny);
        const open = t === 0 || t === DOOR || t === SECRET || (throughRedDoor && t === RED_DOOR);
        if (!open || seen.has(key) || lv.blockers.has(key)) continue;
        seen.add(key);
        queue.push([nx, ny]);
      }
    }
    return seen;
  };
  const withoutKey = reachable(false);
  const withKey = reachable(true);
  const nextToExit = (set) => {
    for (let y = 0; y < lv.height; y++) {
      for (let x = 0; x < lv.width; x++) {
        if (lv.tile(x, y) !== EXIT) continue;
        if (DIRS.some(([dx, dy]) => set.has(x + dx + ',' + (y + dy)))) return true;
      }
    }
    return false;
  };

  const key = lv.spawns.find((s) => s.kind === 'key');
  if (!key) problems.push('geen sleutelkaart');
  else if (!withoutKey.has(Math.floor(key.x) + ',' + Math.floor(key.y))) problems.push('sleutelkaart ligt achter de rode deur');
  if (nextToExit(withoutKey)) problems.push('uitgang is te halen zonder sleutelkaart');
  if (!nextToExit(withKey)) problems.push('uitgang is onbereikbaar');
  for (const s of lv.spawns) {
    if (!withKey.has(Math.floor(s.x) + ',' + Math.floor(s.y))) problems.push(`onbereikbaar: ${s.kind} op ${s.x},${s.y}`);
  }

  // overzicht
  const count = {};
  for (const s of lv.spawns) count[s.kind] = (count[s.kind] || 0) + 1;
  const summary = Object.entries(count).map(([k, n]) => `${k} ${n}`).join(', ');
  console.log(`${data.name}: ${problems.length ? 'FOUT' : 'OK'}  (geheimen ${lv.totalSecrets}; ${summary})`);
  for (const p of problems) console.log('   - ' + p);
  if (problems.length) failed = true;
}

console.log('Sprites: ' + (spriteErrors.length ? spriteErrors.join('; ') : 'OK'));
if (spriteErrors.length) failed = true;
process.exit(failed ? 1 : 0);

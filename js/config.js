// Alle instellingen op één plek, zodat je de game makkelijk kunt tunen.
const W = 320;              // breedte van het scherm in pixels
const H = 200;              // hoogte van het scherm in pixels
const VIEW_H = 160;         // hoogte van het 3D-beeld; daaronder zit de HUD
const STEP = 1 / 60;        // vaste tijdstap: de game rekent 60 keer per seconde

const TEX = 64;             // muur-textures zijn 64x64 pixels
const SPR = 16;             // sprites worden getekend als 16x16 pixel-art...
const SPR_OUT = 32;         // ...en daarna verdubbeld naar 32x32 (zie scale2x in sprites.js)
const FOV_PLANE = 0.66;     // breedte van het camera-vlak (0.66 = ongeveer 66 graden kijkhoek)

const MOVE_SPEED = 2.6;     // tegels per seconde
const TURN_SPEED = 1.9;     // radialen per seconde (topsnelheid; zie het optrekken in player.js)
const PLAYER_RADIUS = 0.22; // hoe "dik" de speler is voor botsingen
const ENEMY_RADIUS = 0.25;
const PICKUP_RANGE = 0.6;   // hoe dichtbij je moet zijn om iets op te pakken

const DOOR_SPEED = 1.8;     // hoe snel een deur open/dicht schuift
const DOOR_OPEN_TIME = 4;   // seconden dat een deur open blijft

// Moeilijkheden: damage = hoeveel schade jij krijgt, hp = hoe sterk vijanden zijn, ammo = munitie
// damage = schade die jij krijgt, hp = health van vijanden, ammo = munitie uit pickups,
// thin = elke zoveelste gewone soldaat/officier blijft weg (0 = niemand), sight = hoe ver ze je opmerken
const DIFFICULTIES = [
  { name: 'IK WIL GEWOON OVERLEVEN', info: 'MINDER VIJANDEN, WEINIG SCHADE', damage: 0.5, hp: 0.75, ammo: 1.5, thin: 3, sight: 0.8 },
  { name: 'IK KAN WEL WAT HEBBEN', info: 'ZOALS HET BEDOELD IS', damage: 1, hp: 1, ammo: 1, thin: 0, sight: 1 },
  { name: 'KOM MAAR OP', info: 'STERKERE VIJANDEN, MINDER MUNITIE', damage: 1.4, hp: 1.25, ammo: 0.8, thin: 0, sight: 1.15 },
  { name: 'IK BEN ZELF DE NACHTMERRIE', info: 'ELK SCHOT KAN JE LAATSTE ZIJN', damage: 2, hp: 1.5, ammo: 0.6, thin: 0, sight: 1.3 },
];

const MAKER = 'SEM'; // naam in de credits

const START_LIVES = 3;
const START_AMMO = 24;
const MAX_AMMO = 99;

const COLORS = {
  text: '#ffffff',
  hud: '#161a26',
  hudLine: '#3a4466',
  accent: '#ffd23f',
  red: '#e43b44',
  dim: '#7d88b0',
};

// Kleine hulpfuncties
const rand = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

# DEAD STATION

Een retro first-person shooter met raycasting, gemaakt voor de module Retrogame (6.2).
Pure HTML, CSS en JavaScript, zonder engine of framework. Speelbaar op de Arcadekast.

## Spelen

Open `index.html` in de browser. Of start een lokale server:

```
python3 -m http.server 8000
```

en ga naar http://localhost:8000

| Actie            | Toetsenbord         | Gamepad / Arcadekast |
|------------------|---------------------|----------------------|
| Lopen / draaien  | pijltjes of WASD    | joystick / d-pad     |
| Schieten         | Z of Ctrl           | knop A (0)           |
| Deur openen      | X of Spatie         | knop B (1)           |
| Zijwaarts lopen  | Q / E               | schouderknoppen      |
| Kaart            | M of Tab            | knop Y (3)           |
| Start            | Enter               | Start                |
| Volledig scherm  | F                   |                      |

## Opbouw van de code

| Bestand            | Wat het doet |
|--------------------|--------------|
| `js/config.js`     | Alle instellingen en kleine hulpfuncties |
| `js/font.js`       | Eigen 3x5 pixelfont |
| `js/input.js`      | Toetsenbord en gamepad samengevoegd tot acties |
| `js/audio.js`      | Geluidseffecten, live gemaakt met de Web Audio API |
| `js/particles.js`  | Vonken en bloed |
| `js/textures.js`   | Muur-textures, met code gegenereerd |
| `js/level.js`      | Level als tekst-grid, botsingen en schuifdeuren |
| `js/raycaster.js`  | Tekent het 3D-beeld (DDA-raycasting) |
| `js/player.js`     | Lopen, draaien, schieten, deuren gebruiken |
| `js/hud.js`        | Wapen, statusbalk, gezichtje en minimap |
| `js/game.js`       | Game-states en de gameloop |

## Planning week 1 (14-18 december 2026)

- [x] Ma: raycaster, textures, rondlopen, schuifdeuren, HUD
- [ ] Di: vijanden als sprites (met z-buffer achter muren verbergen)
- [ ] Wo: schieten raakt vijanden, vijanden vallen aan, health
- [ ] Do: pickups (munitie, health, sleutelkaart), afgesloten deuren, uitgang
- [ ] Vr: testen op de Arcadekast, geluid, highscore, opschonen

# DEAD STATION

Een retro first-person shooter met raycasting, gemaakt voor de module Retrogame (6.2).
Pure HTML, CSS en JavaScript, zonder engine of framework. Speelbaar op de Arcadekast.

Er is iets misgegaan op het ruimtestation, en het bedrijf erachter stuurt huurlingen om alle getuigen op te ruimen.
Jij bent de laatste getuige. Vecht je een weg door vijf decks, vind op elk deck de rode sleutelkaart en bereik de ontsnappingscapsule op de commandobrug.

## Spelen

Open `index.html` in de browser. Of start een lokale server:

```
python3 -m http.server 8000
```

en ga naar http://localhost:8000

De standaardtoetsen zijn de klassieke indeling van vroege-jaren-90-shooters.

| Actie                  | Toetsenbord                  | Gamepad / Arcadekast |
|------------------------|------------------------------|----------------------|
| Lopen / draaien        | pijltjes (of WASD)           | joystick / d-pad     |
| Schieten               | Ctrl (of Z)                  | knop A (0)           |
| Gebruiken (deur, lift) | Spatie (of X)                | knop B (1)           |
| Zijwaarts lopen        | Alt + pijltjes (of Q / E)    | schouderknoppen      |
| Rennen                 | Shift ingedrukt houden       |                      |
| Wapen kiezen           | 1 mes, 2 pistool, 3 geweer, 4 rotor (C = volgende) | knop X (2) |
| Kaart                  | Tab (of M)                   | knop Y (3)           |
| Start / OK             | Enter                        | Start                |
| Pauze / menu           | Esc (of P)                   | Start                |
| Volledig scherm        | F                            |                      |

## Wat zit erin

- Hoofdmenu met de 3D-wereld op de achtergrond: nieuw spel, missie kiezen, uitleg, highscores, geluid, credits
- 4 moeilijkheden, briefing voor elk deck en een pauzemenu (Esc of P)
- Gehaalde decks kun je later opnieuw kiezen (bewaard in de browser)
- 3 levels (decks), elk met een rode deur waarvoor je de sleutelkaart nodig hebt
- Geheime panelen: muren die je kunt openschuiven, met een bonuskamer erachter
- Gedetailleerde 64x64 textures: panelen, computers, ventilatie, leidingen, ramen met uitzicht op de ruimte
- Pixel-art wapens met terugslag en mondingsvuur
- Vloer en plafond met textures (floor casting), vijanden met sterfanimatie
- Sprites worden met Scale2x verdubbeld naar 32x32 en krijgen omlijning en licht/schaduw
- HUD van metalen panelen met verzonken schermpjes
- 3 soorten soldaten: **officier** (snel, schiet vaak), **soldaat** (standaard), **heavy** (zwaar gepantserd, schiet 3 tegelijk)
- Vijanden zoeken je op met pathfinding (BFS) en openen zelf deuren
- 4 wapens: mes (stil, geen munitie), pistool, plasmageweer en rotorkanon
- 5 decks: Hangar, Laboratorium, Reactor, Verblijven en Commandobrug
- Vijanden: menselijke bewakers (officier, soldaat, heavy) met schiet- en pijnframes, generaals met Duitse namen (deck 4-5) en eindbaas General von Stahl (deck 5, met levensbalk en tweede fase)
- Bewakers roepen Duitse kreten ("Halt!", "Alarm!", "Nein!"), uitgerekend met een eigen mini-spraaksynthesizer
- Bewakers laten munitie vallen, of hun wapen als je dat nog niet hebt (geweer vanaf deck 2, rotorkanon vanaf deck 3)
- Eindfilmpje met de ontsnapping en je totaalscores
- Decoratie in de levels (lampen, vaten, planten, kratten) en posters op de muren
- Eigen licht per deck (rood alarmlicht in de reactor), 2 geheimen per deck
- Kaart toont alleen waar je al geweest bent

Levels controleren na een wijziging: `node tools/validate.js`
- Pickups: munitie, medkit, sleutelkaart, datachips (punten), extra leven
- Score met bonus voor tijd, alle vijanden en alle datachips
- 3 levens, game over, highscorelijst met initialen (bewaard in de browser)
- Alle graphics en geluiden worden met code gemaakt: geen plaatjes of geluidsbestanden

## Opbouw van de code

| Bestand             | Wat het doet |
|---------------------|--------------|
| `js/config.js`      | Alle instellingen en kleine hulpfuncties |
| `js/font.js`        | Eigen 3x5 pixelfont |
| `js/input.js`       | Toetsenbord en gamepad samengevoegd tot acties |
| `js/audio.js`       | Geluidseffecten en achtergrondgebrom (Web Audio API) |
| `js/particles.js`   | Bloedspatten bij treffers |
| `js/textures.js`    | Muur-textures, met code gegenereerd |
| `js/sprites.js`     | Pixel-art van vijanden en spullen, als tekst |
| `js/sounds.js`      | Recepten voor alle geluidseffecten (8-bit, 11 kHz, uitgerekend met code) |
| `js/speech.js`      | Mini-spraaksynthesizer: Duitse kreten uit klanken (formanten en ruis) |
| `js/weaponart.js`   | Pixel-art van de wapens in je hand en het mondingsvuur |
| `js/level.js`       | Level-grid, botsingen, deuren, zichtlijn en pathfinding |
| `js/levels.js`      | De drie levels als tekst (teken je eigen level!) |
| `js/raycaster.js`   | Tekent het 3D-beeld (DDA-raycasting) en de sprites |
| `js/enemies.js`     | Vijanden (states: idle, chase, attack, dead) en hun kogels |
| `js/items.js`       | Pickups |
| `js/player.js`      | Lopen, draaien, schieten, wapens, gebruiken, schade |
| `js/hud.js`         | Wapen, statusbalk, gezichtje en minimap |
| `js/highscores.js`  | Top 5 in localStorage |
| `js/menu.js`        | Hoofdmenu, missie- en moeilijkheidskeuze, uitleg, credits en pauzemenu |
| `js/screens.js`     | Schermen buiten het spelen: score-overzicht, briefing, game over, naam invullen |
| `js/game.js`        | Game-states (menu, spelen, dood, level klaar, ...) en de gameloop |

## Planning week 1 (14-18 december 2026)

- [x] Ma: raycaster, textures, rondlopen, schuifdeuren, HUD
- [x] Di: vijanden, schieten, pickups, sleutelkaart, uitgang, 3 levels, highscores
- [ ] Wo: zelf spelen en balans aanpassen (moeilijkheid, munitie, health)
- [ ] Do: testen op de Arcadekast, knoppen goed zetten
- [ ] Vr: opschonen, laatste puntjes, code doorlopen voor de uitleg

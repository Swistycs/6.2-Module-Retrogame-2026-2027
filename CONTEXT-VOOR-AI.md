# Context: DEAD STATION (voor een AI-assistent)

Dit bestand legt uit waar dit project over gaat en hoe het in elkaar zit,
zodat je meteen verder kunt helpen. Stand van zaken: **woensdag 16 december 2026** (avond).

## De opdracht

- Schoolmodule **6.2 - Retrogame (2026/2027)**. De student maakt een eigen retrogame.
- **Week 1 (14-18 dec 2026):** een individueel prototype, gemaakt met AI ("vibe coding").
  - Alles in een git-repo, met **minstens 1 commit per dag**.
  - Alle AI-prompts worden bijgehouden in `PROMPTS.md`.
- **Week 2-4 (na de kerst):** de game moet speelbaar zijn op de **Arcadekast**.
  Daarna volgt een **CGI** (gesprek), waarin de student **alle code moet kunnen uitleggen**. Dat is 50% van het cijfer.
  - Houd de code daarom eenvoudig en leesbaar, met uitleg in het commentaar.
  - Geen slimme trucs die moeilijk uit te leggen zijn.
- Repo (privé): github.com/Swistycs/6.2-Module-Retrogame-2026-2027

## De game

**DEAD STATION** is een first-person shooter met raycasting, in de stijl van vroege jaren-90-shooters.

- **Verhaal:** op ruimtestation HELIX-4 is iets misgegaan in het lab. Het bedrijf stuurt gewapende huurlingen om alle getuigen op te ruimen. Jij bent de laatste getuige en moet via vijf decks ontsnappen naar de capsule op de commandobrug.
- **Spelverloop:** in elk deck vind je de rode sleutelkaart, open je de rode deur en neem je de lift (uitgang).
- **Belangrijke afspraak:** alles is eigen werk. We kopiëren **niets** uit Wolfenstein 3D of andere games: geen namen, nazi-thema, levels, plaatjes, menuteksten of code (ook niet uit bestaande repo's zoals Emupedia). Het genre en de algemene mechanics (raycasting, sleutelkaarten, geheime muren, score-overzicht) zijn prima, maar de invulling is altijd eigen.

## Techniek

- Pure **HTML, CSS en vanilla JavaScript**, zonder framework of engine.
  - Gewone `<script>`-tags, geen modules. Zo werkt `index.html` ook direct vanaf de schijf (file://).
  - De volgorde van de scripts in `index.html` doet ertoe.
- Canvas van **320x200**, met integer schaling en `image-rendering: pixelated`.
  - Het 3D-beeld is 160 px hoog (`VIEW_H`), de HUD eronder 40 px.
- **Gameloop:** vaste stap van 1/60 seconde met een accumulator.
- **Raycasting:** DDA per kolom, met een zBuffer.
  - Deuren zitten midden in een tegel en schuiven open.
  - Vloer en plafond hebben textures (floor casting).
- **Sprites:** pixel-art als tekst (16x16, één teken per pixel plus een palet). Bij het laden worden ze vergroot met Scale2x naar 32x32, met een omlijning en licht/schaduw.
  - Muurtextures (64x64) worden ook met code gemaakt. Er zijn geen afbeeldingsbestanden.
- **Geluid:** alle effecten en het achtergrondgezoem komen uit de Web Audio API.
- **Vijand-AI:** een state machine (idle, chase, attack, dying, dead) met BFS-pathfinding over het grid en een line-of-sight-check.
- **Opslag:** highscores, vrijgespeelde decks en geluid aan/uit staan in `localStorage`.
- **Besturing:** toetsenbord en gamepad worden samengevoegd tot acties. Dat is nodig voor de Arcadekast.
- Commentaar en teksten in de game zijn **Nederlands**. De font is een eigen 3x5-pixelfont met alleen hoofdletters, cijfers en een paar leestekens.

## Bestanden

| Bestand | Wat het doet |
|---|---|
| `index.html`, `css/style.css` | Pagina met het canvas |
| `js/config.js` | Constanten, kleuren, hulpfuncties, de 4 moeilijkheden, `MAKER` (naam in de credits) |
| `js/font.js` | Eigen pixelfont en `drawText()` |
| `js/input.js` | Toetsenbord en gamepad omzetten naar acties (`pressed`, `down`) |
| `js/audio.js` | `Sfx`: geluid afspelen, melodietjes en muziek (Web Audio) |
| `js/sounds.js` | Recepten voor alle geluidseffecten: sample voor sample uitgerekend, 8-bit/11 kHz |
| `js/speech.js` | Mini-spraaksynthesizer: Duitse kreten van de bewakers, opgebouwd uit klanken (formanten, ruis, ploffers) |
| `js/particles.js` | Bloedspatten |
| `js/textures.js` | Muur-, vloer- en plafondtextures, gemaakt met code |
| `js/sprites.js` | Sprites van vijanden, spullen en decoratie, plus Scale2x en diepte |
| `js/weaponart.js` | Wapens in je hand, mondingsvuur, wapen-icoontjes voor de HUD |
| `js/level.js` | De `Level`-class: tegels, deuren, geheime panelen, decoratie, line of sight, pathfinding, botsingen |
| `js/levels.js` | De 5 decks als tekst-kaarten. De legenda staat bovenaan het bestand |
| `js/raycaster.js` | Het 3D-beeld tekenen: muren, vloer, plafond, sprites |
| `js/enemies.js` | Vijandtypes, de vijand-AI en de plasmakogels |
| `js/items.js` | Spullen oppakken |
| `js/player.js` | Wapens, lopen, aanvallen, gebruiken, schade |
| `js/hud.js` | Wapen in beeld, statusbalk, gezichtje, minimap, levensbalk van de baas |
| `js/highscores.js` | Top 5 |
| `js/menu.js` | Hoofdmenu, missie kiezen, moeilijkheid, uitleg, highscores, credits, pauzemenu, voortgang |
| `js/screens.js` | Score-overzicht, briefing, game over/gewonnen, initialen invullen |
| `js/game.js` | Game-states, levels laden, score, de loop en het 3D-scherm tekenen |
| `PROMPTS.md` | Logboek van alle AI-prompts per dag (verplicht voor school) |

## Wat er nu in zit

- **5 decks:** Hangar, Laboratorium, Reactor, Verblijven en Commandobrug. Elk deck heeft een sleutelkaart, een rode deur, 2 geheime panelen met een bonuskamer, een par-tijd, eigen licht en een eigen baslijntje.
- **Vijanden:** menselijke bewakers in eigen uniformen (geen kopie van Wolfenstein), bijna muurhoog. Elke bewaker heeft een loop-, richt-, schiet- (mondingsvuur), pijn- en sterfframe.
  - officier: snel en zwak, witte pet;
  - soldaat: de standaardvijand; vanaf deck 2 draagt hij een geweer dat hij laat vallen;
  - heavy: helm en vest, veel health, drie schoten tegelijk en een klap van dichtbij; vanaf deck 3 laat hij zijn rotorkanon vallen;
  - generaal (deck 4-5): grijze jas, taai, twee kogels tegelijk; elk heeft een verzonnen Duitse naam (GENERAL VOGEL, RICHTER, ...);
  - eindbaas **General von Stahl** op deck 5: schiet een waaier van 5 schoten en heeft een levensbalk.
- **Wapens:**
  - mes: stil, geen munitie;
  - pistool;
  - plasmageweer: automatisch;
  - rotorkanon: heel snel.
  - Als de munitie op is, schakel je automatisch over op het mes.
- **Einde:** eindfilmpje (capsule, ontploffend station) met totaalscores over alle decks.
- **Baas:** de lift op deck 5 zit op slot tot von Stahl verslagen is; onder 50% health gaat hij naar fase 2.
- **Sfeer:** eigen licht per deck (blauw, haperend, rood alarm) en een baslijntje per deck. Twee geheimen per deck. De kaart toont alleen ontdekte gebieden.
- **Spullen:** munitie of het wapen van een gevallen bewaker (als je dat nog niet hebt), medkit, sleutelkaart, datachips (punten), extra leven.
- **Decoratie:** hanglampen, vaten, planten en kratten. Vaten, planten en kratten blokkeren hun tegel. Op de muren hangen posters van het bedrijf HELIX.
- **Schermen:** hoofdmenu, missie kiezen, 4 moeilijkheden met eigen teksten, briefing per deck, pauzemenu, score-overzicht per deck (vijanden, chips, geheimen, tijd tegenover par, bonus), game over en gewonnen, highscores met initialen.

## Werkafspraken

- Werk **stap voor stap**, niet alles in één keer.
- **1 commit per dag** met een duidelijke Nederlandse commitboodschap.
- Voeg elke nieuwe prompt met een korte samenvatting van het resultaat toe aan **`PROMPTS.md`**.
- Na elke wijziging aan de levels:
  - alle rijen even lang;
  - de rand helemaal dicht;
  - een deur of geheim paneel altijd tussen twee muren;
  - de sleutel bereikbaar zonder de rode deur;
  - alles bereikbaar, waarbij vaten, planten en kratten als muur tellen.
- Test in de browser en kijk of de console fouten geeft.
- Houd de code uitlegbaar voor het CGI.

## Mogelijke volgende stappen

- Levels controleren: `node tools/validate.js` (moet altijd OK geven).
- Balans: is de baas te sterk, is er genoeg munitie op elke moeilijkheid?
- Testen op de Arcadekast: knoppenindeling en schermvullend spelen.
- Een vierde deck of een geheim level.
- Voor het CGI: de belangrijkste onderdelen doorlopen (raycaster, DDA, sprite-projectie, pathfinding, state machine).

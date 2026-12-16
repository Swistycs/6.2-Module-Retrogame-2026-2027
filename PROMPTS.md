# Gebruikte AI-prompts

Logboek van de prompts die ik aan AI (Claude) heb gegeven tijdens het maken van deze game.

## Maandag 14 december 2026

1. Opdracht van de module laten lezen: "dit gaan we nu maken, hoe gaan we dit doen?"
2. Samen ideeën bedacht; gekozen voor een retro first-person shooter met raycasting.
   Setting: verlaten ruimtestation met mutanten ("DEAD STATION").
3. "Bouw de basis: raycaster met textures, rondlopen, schuifdeuren en een HUD. Nog niet alles in één keer."

Resultaat: speelbare basis waarin je kunt rondlopen en deuren kunt openen.

## Dinsdag 15 december 2026

1. "Laten we nu verder gaan en zorgen dat we hem verder een groot gedeelte afmaken."

Resultaat: vijanden (crawler, gunner, brute) met pathfinding, schieten en schade,
pickups, rode sleutelkaart en deur, uitgang, drie levels, game over en highscores.
Daarna met een testscript gecontroleerd dat alle levels uit te spelen zijn.

2. "Het is nog veel te simpel, het moet er beter uitzien."

Resultaat: 64x64 textures met meer soorten muren (ramen, leidingen, ventilatie),
pixel-art wapens met terugslag en mondingsvuur, geheime panelen met bonuskamers,
fade-in aan het begin van een level.

3. "Ja we gaan verder met DEAD STATION." (vloer/plafond en vijanden mooier)

Resultaat: vloer en plafond met textures (floor casting), lampen in het plafond,
sterfanimatie voor vijanden (ze zakken in elkaar).

4. "Het ziet er nog te goedkoop uit." / "Ik wil dat het soldaten zijn waar je op schiet in plaats van zombies."

Resultaat: sprites 2x scherper met Scale2x plus omlijning en schaduw, metalen HUD,
alle mutanten vervangen door huurlingen (officier, soldaat, heavy).

## Woensdag 16 december 2026

1. "Laten we nog een main menu maken met ook levels en met dat soort teksten."

Resultaat: hoofdmenu met rondkijkende 3D-achtergrond, missie kiezen, 4 moeilijkheden
met eigen teksten, briefing per deck, pauzemenu, uitleg, credits en geluid aan/uit.
Ook opgelost: hele korte toetsaanslagen werden soms gemist.

2. "Kan je zorgen dat de game nog beter wordt, net als Wolfenstein 3D zelf was?"

Geen dingen overgenomen uit Wolfenstein, wel dingen die bij dit soort shooters horen, met eigen invulling:
mes als je munitie op is (stil, geen munitie), rotorkanon als vierde wapen (geheime kamer deck 2
en deck 3), wapens doorwisselen, vijanden laten munitie vallen, eindbaas Commandant Kraal op deck 3
met levensbalk. Vijanden zijn hooguit eens per halve seconde "van slag", zodat snelle wapens ze
niet eindeloos kunnen stilzetten.

3. "Maak het nog iets meer zo" (met een screenshot van Wolfenstein 3D erbij)

Niet nagemaakt: geen vlaggen, portretten, stenen muren of HUD uit die game. Wel het algemene
gevoel van volle kamers, met eigen spullen: hanglampen aan het plafond, vaten, planten en kratten
(die je niet door kunt lopen), ingelijste posters van het bedrijf HELIX op de muren en een vakje
met een plaatje van je wapen in de HUD.

4. (Prompt van ChatGPT geplakt: "master development prompt" met de vraag om eerst de hele repo
   te analyseren en een roadmap te maken.)

Resultaat: analyse met wat werkt, wat half werkt, bugs, risico's en een geprioriteerde roadmap.

5. "Doe maar gewoon alles." / "Het belangrijkste is dat de game goed werkt, besturing kan later."

Resultaat:
- Levelcontrole staat nu in de repo: `node tools/validate.js`.
- Ctrl (schietknop) opent geen browservensters meer.
- Pauze en naam invullen gaan na een tijdje vanzelf verder (arcadekast).
- De lift op deck 3 zit op slot tot Kraal verslagen is. Onder de helft van zijn health wordt hij
  woedend (sneller, 7 schoten).
- Vijanden gaan niet meer in elkaar staan en sommigen lopen rond voordat ze je zien.
- Een lijk in een deuropening valt nu voor de deur.
- Op de makkelijkste stand zijn er minder vijanden. Op de moeilijkste zien ze je van verder.
- Wie via missie kiezen op deck 2 of 3 begint, krijgt het geweer en extra munitie.
- Elk deck heeft eigen licht: blauw in de hangar, haperend in het lab, rood alarm in de reactor.
- In elk deck is een tweede geheime kamer.
- De kaart laat alleen zien waar je al geweest bent.
- Baslijntje per deck (Web Audio, in audio.js).
- Tekenen van de schermen (score-overzicht, briefing, einde, naam) verhuisd naar `js/screens.js`,
  zodat game.js korter en makkelijker uit te leggen is.

6. "Het draaien met de knoppen gaat nog te snel, en zou je zelf de game willen testen en kijken of je nog bugs tegenkomt?"

Resultaat:
- Draaien begint langzaam en trekt op (korte tik = precies richten), topsnelheid lager.
- Getest met een bot die elk deck uitspeelt via de echte besturing, op alle moeilijkheden.
- Bug: vijanden "zagen" je soms door een muurhoek heen en bleven dan eindeloos op de muur schieten.
  De zichtlijn controleert nu tegel voor tegel (DDA), net als de raycaster.
- Bug: lijken bleven wit oplichten na het dodelijke schot.
- Balans: deck 1 was zwaarder dan deck 2 en Kraal te taai. Meer startmunitie (24), sterker pistool,
  soldaten iets zwakker, Kraal 750 health, extra munitie in zijn zaal.

7. "Kan je zorgen dat je de game verder afmaakt dan hij nu is?"

Resultaat:
- Twee nieuwe decks: 4 Verblijven (hutten, kantine, kluisjes) en 5 Commandobrug (ramen, consoles).
- Kraal staat nu op de brug (deck 5); op de reactor staan twee heavies.
- Nieuwe vijand: zwevende bewakingsdrone.
- Nieuwe muurtexture: kluisjes.
- Eindfilmpje: de capsule vliegt weg, het station ontploft, daarna je totaalscores.
- Muziek en licht voor de nieuwe decks.
- Getest met de bot op alle decks en moeilijkheden; de deur naar de brug was te zwaar
  bewaakt (twee drones weg, medkit erbij).

8. "Kan je zorgen dat de keybinds hetzelfde zijn als in Wolfenstein 3D?"

Resultaat: klassieke toetsindeling (functioneel, geen creatief werk): pijltjes lopen/draaien,
Ctrl schieten, spatie gebruiken, Alt + pijltjes zijwaarts, Shift rennen, 1-4 wapen kiezen,
Esc menu. De oude toetsen werken ook nog. "1" is geen starttoets meer (nu mes).

9. "Kan je de originele geluiden van het spel erin zetten?" / "Kan je soortgelijke geluidjes namaken?"

Originele geluiden mogen niet (auteursrecht). Wel eigen geluiden in dezelfde stijl:
`js/sounds.js` rekent alle effecten sample voor sample uit (knallen, deuren, schurende panelen,
stemmen zonder woorden via formanten) en maakt ze expres 8-bit en 11 kHz, zoals vroege jaren 90.
Elk vijandtype heeft een eigen stem (alarm, pijn, sterven), elk soort spul een eigen oppakgeluid.

10. "Ik wil geen aliens, maar bewakers zoals in de echte game, en dat je in latere levels hun wapens kan pakken en daarnaar kan switchen."

Resultaat:
- De robotsoldaten zijn menselijke bewakers geworden: soldaat (pet, olijf uniform), officier
  (witte pet, gouden knopen), heavy (helm, baard, vest) en Kraal (kaal, lange zwarte jas, litteken).
- Vanaf deck 2 dragen soldaten een geweer, vanaf deck 3 dragen heavies een rotorkanon.
  Heb je dat wapen nog niet, dan laten ze het vallen ("GEWEER BUITGEMAAKT! (3)"). Anders een clip.
- Briefings en tips vertellen dat je wapens kunt buitmaken.

11. "Kan het nog iets meer in de stijl van Wolfenstein, die stijl van bewakers?"

Geen kopie van hun bewakers (uniformen, helmen en thema zijn hun ontwerp). Wel de algemene stijl:
- Bewakers zijn groter (bijna muurhoog).
- Nieuw schietframe met fel mondingsvuur (`fireFlash` in enemies.js, 0,12 s per schot).
- Nieuw pijnframe: dichtgeknepen ogen en open mond zolang `painTimer` loopt.
- Meer detail: schouderstukken, borstzakken, gesp, hoge laarzen met glans.
- Getest: line-up in de browser, validator OK, bot haalt deck 1-4 elke keer.

12. "Kan je zorgen dat het eigen Duitse kreten zijn in plaats van elke keer 'oww'?"

Resultaat: `js/speech.js`, een eigen mini-spraaksynthesizer (geen opnames, geen originele geluiden).
Een woord is een rijtje klanken: klinkers via drie formanten, s/sch/ch via gefilterde ruis,
t/k/p als stilte plus ruisstoot, en de Duitse keel-r als trillende stem. Elk type roept
eigen woorden ("Halt!", "Alarm!", "Da ist er!", "Sofort!", "Jetzt!", "Feuer!", "Schnell!"),
pijn ("Au!", "Ach!", "Uff!") en sterven ("Nein!", "Hilfe!", "Ach nein!"). De baas roept
"Eindringling!" en zegt "Unmöglich!" als hij valt. audio.js kiest willekeurig een variant.
Getest door het volume en de frequenties per 20 ms te bekijken (klinkers, sisklanken en
ploffers in de juiste verhouding).

13. "Ik wil geen rondvliegende robots meer, maar echte Duitse generaals met Duitse namen."

Resultaat:
- De drone is weg. Op deck 4 en 5 staan nu generaals: lange grijze jas, pet met goud,
  rode kraagspiegels, medailles. Taaier dan een officier en ze schieten twee kogels tegelijk.
- Elke generaal heeft een verzonnen Duitse naam (VOGEL, RICHTER, ALBRECHT, LORENZ, ...).
  Die zie je als hij je ziet ("GENERAL VOGEL HEEFT JE GEZIEN!") en als hij valt.
- De eindbaas heet nu General von Stahl.
- Eigen uniformen en verzonnen namen: geen echte historische personen en geen nazisymbolen.
- Getest: line-up in de browser, validator OK, bot haalt deck 4 en 5.

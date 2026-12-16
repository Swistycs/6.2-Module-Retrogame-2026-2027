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

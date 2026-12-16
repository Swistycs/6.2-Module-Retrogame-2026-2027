// De levels ("decks" van het station). Teken je eigen level met deze tekens:
//
//   .  vloer              P  startpositie speler (kijkt naar rechts)
//   #  metalen muur       H  waarschuwingsstrepen    C  computer    B  bloed
//   V  ventilatierooster  I  leidingen               W  raam (uitzicht op de ruimte)
//   D  schuifdeur         R  rode deur (sleutelkaart nodig)
//   L  poster van HELIX (gewoon een muur)
//   S  geheim paneel: lijkt een muur, schuift open met "gebruiken"
//   E  uitgang (lift): loop ertegenaan en druk op "gebruiken"
//
//   c  officier   g  soldaat    b  heavy    X  eindbaas (commandant)
//   a  munitie    h  medkit    k  rode sleutelkaart    $  datachip
//   r  plasmageweer           m  rotorkanon    l  extra leven
//   o  plafondlamp   u  vat    p  plant    x  krat   (vat, plant en krat blokkeren de tegel)
//
// Regels: alle rijen even lang, rand helemaal dicht,
// en een deur of geheim paneel staat altijd tussen twee muren in.

const LEVELS = [
  {
    name: 'DECK 1 - HANGAR',
    briefing: [
      'DE NOODLANDING IS MISLUKT.',
      'HUURLINGEN DOORZOEKEN DE HANGAR NAAR OVERLEVENDEN.',
      'VIND DE RODE SLEUTELKAART, OPEN DE RODE DEUR',
      'EN NEEM DE LIFT NAAR HET LABORATORIUM.',
    ],
    par: 100, // seconden; sneller = bonus
    // licht: kleurfilter over het hele beeld (r, g, b), zie Game.lightFor()
    light: { r: 0.92, g: 0.98, b: 1.1 },          // koel blauw hangarlicht
    map: [
      '##WWL###WWW###L##WW#####',
      '#u....p#...g....x#..$.x#',
      '#..P...#....o....#.g...#',
      '#...o..D....a....D..o..#',
      '#......#...g.....#..h..#',
      '##H#D#L#CCC.CCC###..####',
      '#..$...#p...o...u#....u#',
      '#..g...#..g..$...B..g..#',
      '#....o.V....I....#...o.#',
      '#.a....D....#..k.D.....#',
      '#......#....I....V..a.p#',
      '##H###D#L##.###II##R##L#',
      '#x..g....B..#........$.#',
      '#.....o.h...#....og....E',
      '#u.$.....B..#..h......x#',
      '####S###L###IIII##S#####',
      '#.$...$.########.$..$.##',
      '#..a.$..########.a..h.##',
      '########################',
    ],
  },
  {
    name: 'DECK 2 - LABORATORIUM',
    briefing: [
      'IN HET LAB IS HET ALLEMAAL BEGONNEN.',
      'OFFICIEREN WISSEN HIER DE LAATSTE BEWIJZEN.',
      'PAS OP: ER LOOPT EEN HEAVY ROND.',
      'MET HET PLASMAGEWEER HEB JE EEN KANS.',
    ],
    par: 150,
    light: { r: 0.9, g: 1.08, b: 0.95, flicker: true }, // groenig lablicht, lampen haperen
    map: [
      '###L#WWW###LWWWW####L##WWW##',
      '#p...#x......u#u..........x#',
      '#.P..D...c....D....g....$..#',
      '#.o..#...o....#....o.......#',
      '#....#####D####....c.......#',
      '#.a..#.......##L####D#######',
      '#....#p......C.....C......x#',
      '##D###..g....#..k..#...r...#',
      '#....#...o...C..o..C...o...#',
      '#.c..#...$...D..c..D...h...#',
      '#....#...a..u#.....#......p#',
      '#....##DL#####.....####R####',
      '#......c.....#..g..#.......#',
      '#.h..........###D###..b.o..#',
      '#...$.og.....#..o..#.......#',
      '#............#..a..#..$....E',
      '#u..........x#.....#..a...u#',
      '###S####L####IIIII####S#####',
      '#.h.m..############.$.$.$.##',
      '#..a.$.############..a.h..##',
      '############################',
    ],
  },
  {
    name: 'DECK 3 - REACTOR',
    briefing: [
      'DE REACTOR STAAT OP SCHERP.',
      'ACHTER DE LAATSTE LIFT LIGT DE ONTSNAPPINGSCAPSULE.',
      'COMMANDANT KRAAL BEWAAKT DE CAPSULE ZELF.',
      'DIT IS JE LAATSTE KANS. GA!',
    ],
    par: 200,
    light: { r: 1.2, g: 0.8, b: 0.75, alarm: true },    // rood alarmlicht dat pulseert
    map: [
      '##L#IIII####IIIIIII##L##IIII',
      '#u..........#u............p#',
      '#.P..o......D...og....g.o..#',
      '#x..........#.......a......#',
      '#..a....h...##L###D#########',
      '####D#####..#......#......u#',
      '#p.......#..#x.c...#..$....#',
      '#..c.o$..#..D..o...D...lo..#',
      '#........#..#..c...#...a...#',
      '#.g......#..#......##L##D###',
      '#L##..####..####D###......x#',
      '#u...a......#p.....#..g...u#',
      '#..$..oc....#..ko..#...mo..#',
      '#...........#......D.......#',
      '#...g....h..IIIIVVVVIIIIIIII',
      '#...........#x...o......o..#',
      '#..c..o..$..R.....b........#',
      '#...........#.....$....X...E',
      '#x..........#.............u#',
      '#####S##########L###S#######',
      '#.$..l..$..######..$h$..####',
      '#....a.....######.a...a.####',
      '############################',
    ],
  },
];

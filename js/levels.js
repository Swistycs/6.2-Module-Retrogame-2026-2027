// De levels ("decks" van het station). Teken je eigen level met deze tekens:
//
//   .  vloer              P  startpositie speler (kijkt naar rechts)
//   #  metalen muur       H  waarschuwingsstrepen    C  computer    B  bloed
//   V  ventilatierooster  I  leidingen               W  raam (uitzicht op de ruimte)
//   D  schuifdeur         R  rode deur (sleutelkaart nodig)
//   S  geheim paneel: lijkt een muur, schuift open met "gebruiken"
//   E  uitgang (lift): loop ertegenaan en druk op "gebruiken"
//
//   c  officier   g  soldaat    b  heavy    X  eindbaas (commandant)
//   a  munitie    h  medkit    k  rode sleutelkaart    $  datachip
//   r  plasmageweer           m  rotorkanon    l  extra leven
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
    map: [
      '##WW####WWW######WW#####',
      '#......#...g.....#..$..#',
      '#..P...#.........#.g...#',
      '#......D....a....D.....#',
      '#......#...g.....#..h..#',
      '##H#D###CCC.CCC###..####',
      '#..$...#.........#.....#',
      '#..g...#..g..$...B..g..#',
      '#......V....I....#.....#',
      '#.a....D....#..k.D.....#',
      '#......#....I....V..a..#',
      '##H###D####.###II##R####',
      '#...g....B..#........$.#',
      '#.......h...#.....g....E',
      '#..$.....B..#..h.......#',
      '####S#######IIII########',
      '#.$...$.################',
      '#..a.$..################',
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
    map: [
      '#####WWW####WWWW#######WWW##',
      '#....#........#............#',
      '#.P..D...c....D....g....$..#',
      '#....#........#............#',
      '#....#####D####....c.......#',
      '#.a..#.......#######D#######',
      '#....#.......C.....C.......#',
      '##D###..g....#..k..#...r...#',
      '#....#.......C.....C.......#',
      '#.c..#...$...D..c..D...h...#',
      '#....#...a...#.....#.......#',
      '#....##D######.....####R####',
      '#......c.....#..g..#.......#',
      '#.h..........###D###..b....#',
      '#...$..g.....#.....#.......#',
      '#............#..a..#..$....E',
      '#............#.....#..a....#',
      '###S#########IIIII##########',
      '#.h.m..#####################',
      '#..a.$.#####################',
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
    map: [
      '####IIII####IIIIIII#####IIII',
      '#...........#..............#',
      '#.P.........D....g....g....#',
      '#...........#.......a......#',
      '#..a....h...######D#########',
      '####D#####..#......#.......#',
      '#........#..#..c...#..$....#',
      '#..c..$..#..D......D...l...#',
      '#........#..#..c...#...a...#',
      '#.g......#..#......#####D###',
      '####..####..####D###.......#',
      '#....a......#......#..g....#',
      '#..$...c....#..k...#...r...#',
      '#...........#......D.......#',
      '#...g....h..IIIIVVVVIIIIIIII',
      '#...........#..............#',
      '#..c.....$..R.....b........#',
      '#...........#.....$....X...E',
      '#...........#..............#',
      '#####S######################',
      '#.$..l..$..#################',
      '#....a.....#################',
      '############################',
    ],
  },
];

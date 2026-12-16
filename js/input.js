// Invoer van toetsenbord én gamepad, samengevoegd tot acties.
// De rest van de game vraagt alleen naar acties ('fire', 'use'), nooit naar losse toetsen.
const Input = {
  keys: {},
  tapped: {}, // toetsen die sinds de vorige tijdstap zijn ingedrukt (ook als ze alweer los zijn)
  state: {},
  last: {},
  idleTime: 0,     // hoe lang er al niets is ingedrukt (voor de arcadekast: terug naar het menu)
  padButtons: [],  // welke gamepadknoppen nu ingedrukt zijn (nummers), voor het knoppen-scherm
  lastPadButtons: [],

  // Welk gamepadknop-nummer bij welke actie hoort. Arcadekasten gebruiken vaak andere nummers
  // dan een gewone controller, daarom kun je dit in het menu opnieuw instellen.
  padDefaults: { fire: 0, use: 1, weapon: 2, map: 3, strafeLeft: 4, strafeRight: 5, start: 9 },
  padMap: null,

  // Welke toetsen bij welke actie horen. De eerste toets is de klassieke indeling van
  // vroege-jaren-90-shooters: pijltjes, Ctrl schiet, spatie opent, Alt + pijltjes zijwaarts,
  // Shift rennen, 1-4 wapen kiezen. De andere toetsen werken ook.
  map: {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    fire: ['ControlLeft', 'ControlRight', 'KeyZ'],
    use: ['Space', 'KeyX'],
    strafe: ['AltLeft', 'AltRight'],      // vasthouden: links/rechts wordt zijwaarts lopen
    strafeLeft: ['KeyQ'],
    strafeRight: ['KeyE'],
    run: ['ShiftLeft', 'ShiftRight'],     // vasthouden: rennen
    weapon1: ['Digit1'],                  // mes
    weapon2: ['Digit2'],                  // pistool
    weapon3: ['Digit3'],                  // plasmageweer
    weapon4: ['Digit4'],                  // rotorkanon
    weapon: ['KeyC'],                     // volgende wapen
    map: ['Tab', 'KeyM'],
    start: ['Enter'],
    back: ['Escape', 'Backspace'],
    pause: ['Escape', 'KeyP'],
  },

  init() {
    this.loadPadMap();
    addEventListener('keydown', (e) => {
      // Ctrl is een schietknop (veel arcade-encoders sturen Ctrl voor knop 1).
      // Zonder dit zou Ctrl+S/D/A een venster van de browser openen in plaats van te schieten.
      if (e.ctrlKey || e.metaKey) e.preventDefault();
      if (e.code.startsWith('Alt')) e.preventDefault(); // Alt opent anders het menu van de browser
      this.keys[e.code] = true;
      this.tapped[e.code] = true;
      Sfx.unlock(); // browsers staan geluid pas toe na een toetsdruk
      if (e.code === 'KeyF') toggleFullscreen();
      if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Tab') e.preventDefault();
    });
    addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  },

  // Wordt elke tijdstap aangeroepen
  update() {
    this.last = this.state;
    const s = {};
    for (const action in this.map) {
      s[action] = this.map[action].some((key) => this.keys[key] || this.tapped[key]);
    }
    // Een heel korte tik telt zo toch één tijdstap mee
    this.tapped = {};

    // Gamepads (standaard-indeling: 0 = A, 1 = B, 4/5 = schouderknoppen, 9 = start, 12-15 = d-pad)
    s.ax = 0;
    s.ay = 0;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    this.lastPadButtons = this.padButtons;
    this.padButtons = [];
    const m = this.padMap;
    for (const pad of pads) {
      if (!pad) continue;
      const btn = (i) => pad.buttons[i] && pad.buttons[i].pressed;
      pad.buttons.forEach((b, i) => { if (b.pressed) this.padButtons.push(i); });
      if (Math.abs(pad.axes[0] || 0) > 0.3) s.ax = pad.axes[0];
      if (Math.abs(pad.axes[1] || 0) > 0.3) s.ay = pad.axes[1];
      if (btn(14)) s.left = true;
      if (btn(15)) s.right = true;
      if (btn(12)) s.up = true;
      if (btn(13)) s.down = true;
      for (const action in m) if (btn(m[action])) s[action] = true;
      if (btn(8)) s.start = true; // "select" werkt ook als start
    }

    // Analoge stick ver genoeg uitgeslagen telt ook als richting (handig in menu's)
    if (s.ax < -0.6) s.left = true;
    if (s.ax > 0.6) s.right = true;
    if (s.ay < -0.6) s.up = true;
    if (s.ay > 0.6) s.down = true;

    // Richtingtoetsen winnen van de analoge stick
    if (s.left) s.ax = -1;
    if (s.right) s.ax = 1;
    if (s.up) s.ay = -1;
    if (s.down) s.ay = 1;

    this.state = s;

    // Niets ingedrukt? Dan tellen we de tijd. Elke knop of beweging zet hem weer op 0.
    const active = Object.keys(s).some((k) => s[k] === true) || s.ax || s.ay || this.padButtons.length;
    this.idleTime = active ? 0 : this.idleTime + STEP;
  },

  // Gamepadknop die in deze tijdstap net is ingedrukt (of -1). Voor het knoppen instellen.
  newPadButton() {
    for (const b of this.padButtons) if (!this.lastPadButtons.includes(b)) return b;
    return -1;
  },

  hasGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    return [...pads].some((p) => p);
  },

  loadPadMap() {
    try {
      this.padMap = { ...this.padDefaults, ...JSON.parse(localStorage.getItem('dead-station-pad')) };
    } catch (e) {
      this.padMap = { ...this.padDefaults };
    }
  },

  savePadMap() {
    try {
      localStorage.setItem('dead-station-pad', JSON.stringify(this.padMap));
    } catch (e) {
      // geen opslag beschikbaar: alleen voor deze sessie
    }
  },

  // Wordt de actie op dit moment vastgehouden?
  down(action) {
    return !!this.state[action];
  },

  // Is de actie in deze tijdstap net ingedrukt?
  pressed(action) {
    return !!this.state[action] && !this.last[action];
  },
};

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    // In volledig scherm mag de pagina ook toetsen als Ctrl+W "vastpakken" (Keyboard Lock),
    // zodat een schietknop nooit per ongeluk het tabblad sluit.
    document.documentElement.requestFullscreen?.()
      .then(() => navigator.keyboard?.lock?.())
      .catch(() => {});
  } else {
    navigator.keyboard?.unlock?.();
    document.exitFullscreen?.();
  }
}

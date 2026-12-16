// Invoer van toetsenbord én gamepad, samengevoegd tot acties.
// De rest van de game vraagt alleen naar acties ('fire', 'use'), nooit naar losse toetsen.
const Input = {
  keys: {},
  tapped: {}, // toetsen die sinds de vorige tijdstap zijn ingedrukt (ook als ze alweer los zijn)
  state: {},
  last: {},

  // Welke toetsen bij welke actie horen (ook handig voor een arcadekast met toetsenbord-encoder)
  map: {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    fire: ['KeyZ', 'ControlLeft', 'KeyJ'],
    use: ['KeyX', 'Space', 'KeyK'],
    strafeLeft: ['KeyQ'],
    strafeRight: ['KeyE'],
    weapon: ['KeyC', 'ShiftLeft'],
    map: ['KeyM', 'Tab'],
    start: ['Enter', 'Digit1'],
    back: ['Escape', 'Backspace'],
    pause: ['Escape', 'KeyP'],
  },

  init() {
    addEventListener('keydown', (e) => {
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
    for (const pad of pads) {
      if (!pad) continue;
      const btn = (i) => pad.buttons[i] && pad.buttons[i].pressed;
      if (Math.abs(pad.axes[0] || 0) > 0.3) s.ax = pad.axes[0];
      if (Math.abs(pad.axes[1] || 0) > 0.3) s.ay = pad.axes[1];
      if (btn(14)) s.left = true;
      if (btn(15)) s.right = true;
      if (btn(12)) s.up = true;
      if (btn(13)) s.down = true;
      if (btn(0)) s.fire = true;
      if (btn(1)) s.use = true;
      if (btn(2)) s.weapon = true;
      if (btn(4)) s.strafeLeft = true;
      if (btn(5)) s.strafeRight = true;
      if (btn(3)) s.map = true;
      if (btn(9) || btn(8)) s.start = true;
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
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
  else document.exitFullscreen?.();
}

// Hoofdbestand: game-states (titel / spelen), de gameloop en het schalen van het scherm.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const Game = {
  state: 'title',
  level: null,
  player: null,
  showMap: false,
  shake: 0,
  time: 0,

  start() {
    this.level = new Level(LEVEL_1);
    this.player = new Player(this.level.start.x, this.level.start.y);
    this.state = 'play';
  },

  update(dt) {
    this.time += dt;

    if (this.state === 'title') {
      if (Input.pressed('start') || Input.pressed('fire')) this.start();
      return;
    }

    if (Input.pressed('map')) this.showMap = !this.showMap;
    this.player.update(dt, this.level);
    this.level.update(dt, this.player);
    Particles.update(dt);
    this.shake *= 0.85;
  },

  draw() {
    if (this.state === 'title') return this.drawTitle();

    Raycaster.render(ctx, this.player, this.level);
    Particles.draw(ctx);

    // schermschudden: verschuif alleen het wapen, het 3D-beeld staat via putImageData vast
    ctx.save();
    ctx.translate(Math.round(rand(-1, 1) * this.shake), Math.round(rand(-1, 1) * this.shake));
    Hud.drawWeapon(ctx, this.player);
    ctx.restore();

    // klein vizier in het midden
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(W / 2, VIEW_H / 2 - 2, 1, 5);
    ctx.fillRect(W / 2 - 2, VIEW_H / 2, 5, 1);

    if (this.showMap) Hud.drawMinimap(ctx, this.player, this.level);
    Hud.drawBar(ctx, this.player, this.level);
  },

  drawTitle() {
    ctx.fillStyle = '#05050a';
    ctx.fillRect(0, 0, W, H);

    // rode noodverlichting die langzaam pulseert
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 2);
    ctx.fillStyle = `rgba(160, 20, 30, ${0.15 + pulse * 0.15})`;
    ctx.fillRect(0, 0, W, H);

    drawText(ctx, 'DEAD', W / 2, 40, '#e43b44', 6, 'center');
    drawText(ctx, 'STATION', W / 2, 76, '#ffffff', 5, 'center');
    drawText(ctx, 'NIEMAND HEEFT HET STATION ZIEN VERLATEN', W / 2, 116, '#7d88b0', 1, 'center');

    if (Math.floor(this.time * 2) % 2 === 0) {
      drawText(ctx, 'PRESS START', W / 2, 140, COLORS.accent, 2, 'center');
    }
    drawText(ctx, 'JOYSTICK: LOPEN  A: SCHIETEN  B: DEUR  M: KAART', W / 2, 182, '#5b647f', 1, 'center');
  },
};

// Schaal het canvas zo groot mogelijk, in hele stappen zodat de pixels scherp blijven
function resize() {
  let scale = Math.min(innerWidth / W, innerHeight / H);
  if (scale >= 1) scale = Math.floor(scale);
  canvas.style.width = W * scale + 'px';
  canvas.style.height = H * scale + 'px';
}
addEventListener('resize', resize);
resize();

// Gameloop met vaste tijdstap: de game loopt op elke computer even snel
let lastTime = performance.now();
let accumulator = 0;
function frame(now) {
  accumulator += Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  while (accumulator >= STEP) {
    Input.update();
    Game.update(STEP);
    accumulator -= STEP;
  }
  Game.draw();
  requestAnimationFrame(frame);
}

Input.init();
Raycaster.init(ctx);
requestAnimationFrame(frame);

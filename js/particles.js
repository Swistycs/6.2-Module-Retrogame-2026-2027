// Particles: kleine pixels die wegschieten en uitdoven (explosies, vonken).
const Particles = {
  list: [],

  spawn(x, y, count, color, speed = 60, life = 0.6) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const s = Math.random() * speed;
      this.list.push({
        x, y,
        vx: Math.cos(angle) * s,
        vy: Math.sin(angle) * s,
        life: life * rand(0.5, 1),
        maxLife: life,
        color,
      });
    }
  },

  update(dt) {
    for (const p of this.list) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.93; // wrijving
      p.vy *= 0.93;
      p.life -= dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
  },

  draw(ctx) {
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
    ctx.globalAlpha = 1;
  },

  clear() {
    this.list = [];
  },
};

// Particles and screen shake: loose feathers when Tom is hit, dust when he lands, sparkles from
// corn, embers from ovens and straw from a haystack. Screen-space, independent of the rules.
import { PALETTE as P } from '../config.js';

export class Effects {
  constructor() {
    this.particles = [];
    this.shake = 0;
  }

  burst(kind, x, y, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 220;
      this.particles.push({
        kind,
        x,
        y,
        vx: Math.cos(angle) * speed - (kind === 'dust' ? 120 : 0),
        vy: Math.sin(angle) * speed - (kind === 'feather' ? 120 : 60),
        life: kind === 'feather' ? 1.6 : 0.7,
        age: 0,
        spin: Math.random() * 6,
        color: kind === 'feather' ? [P.rust, P.pumpkin, P.cream, P.bark][i % 4] : kind === 'spark' ? P.corn : kind === 'straw' ? P.mustard : '#c9a27a',
      });
    }
  }

  feathers(x, y) { this.burst('feather', x, y, 14); this.shake = 0.35; }
  dust(x, y) { this.burst('dust', x, y, 6); }
  sparkle(x, y) { this.burst('spark', x, y, 8); }
  straw(x, y) { this.burst('straw', x, y, 16); }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt);
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'feather') {
        p.vx *= 0.96;
        p.vy = p.vy * 0.95 + 30 * dt * 10;
      } else {
        p.vy += 500 * dt;
      }
      p.spin += dt * 4;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
  }

  shakeOffset() {
    if (this.shake <= 0) return [0, 0];
    const m = this.shake * 22;
    return [(Math.random() - 0.5) * m, (Math.random() - 0.5) * m];
  }

  draw(ctx) {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      if (p.kind === 'feather') ctx.ellipse(0, 0, 4, 11, 0, 0, Math.PI * 2);
      else if (p.kind === 'straw') ctx.rect(-6, -1, 12, 2);
      else ctx.arc(0, 0, p.kind === 'spark' ? 3 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

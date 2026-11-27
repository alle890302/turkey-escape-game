// The world scrolling past Gus: stages, obstacles, haystacks, ovens,
// falling knives, corn and feathers. Spawns are seeded and fair:
// every hazard is telegraphed and every gap is jumpable.
import { CONFIG, stageAt } from './config.js';

export class World {
  constructor(rng) {
    this.rng = rng;
    this.reset();
  }

  reset() {
    this.distancePx = 0;
    this.distanceM = 0;
    this.obstacles = [];
    this.particles = [];
    this.nextSpawnX = 900;
    this.time = 0;
    // A gentle opening stretch so the first seconds teach the jump.
    this.spawnPreset('fence', 950, 0);
    this.spawnPreset('corn', 1150, 0);
    this.spawnPreset('haystack', 1450, 0);
    this.nextSpawnX = 1750;
  }

  get stage() {
    return stageAt(this.distanceM);
  }

  get speed() {
    return Math.min(CONFIG.MAX_SPEED, CONFIG.BASE_SPEED + this.distanceM * CONFIG.SPEED_PER_M);
  }

  spawnPreset(kind, x, dx) {
    const o = { kind, x: x + dx, y: CONFIG.GROUND_Y, t: 0, hit: false, taken: false };
    if (kind === 'fence') {
      o.w = 46;
      o.h = 64;
    } else if (kind === 'crate') {
      o.w = 58;
      o.h = 58;
    } else if (kind === 'mud') {
      o.w = 150;
      o.h = 14;
    } else if (kind === 'haystack') {
      o.w = 110;
      o.h = 96;
    } else if (kind === 'oven') {
      o.w = 150;
      o.h = 118;
    } else if (kind === 'knife') {
      // A falling knife: spawns above, telegraphs, then drops on a target x.
      o.w = 26;
      o.h = 92;
      o.y = 60;
      o.state = 'warn';
      o.targetX = x + dx;
      o.vy = 0;
    } else if (kind === 'swinger') {
      // A knife on a long rope from the barn rafters: a pendulum hazard.
      // It only threatens near the bottom of its swing — timing beats it.
      o.w = 30;
      o.h = 110;
      o.state = 'swing';
      o.angle = -0.9;
      o.angleV = 0;
      o.anchorY = 70;
      o.len = 460;
    } else if (kind === 'corn') {
      o.w = 30;
      o.h = 30;
      o.y = CONFIG.GROUND_Y - 70;
    } else if (kind === 'feather') {
      o.w = 34;
      o.h = 34;
      o.y = CONFIG.GROUND_Y - 150;
    }
    this.obstacles.push(o);
    return o;
  }

  // Pick the next hazard by stage and difficulty. Gaps grow with speed so
  // the run stays fair: nothing spawns inside the turkey's landing zone.
  spawnNext() {
    const d = this.distanceM;
    const r = this.rng;
    const diff = Math.min(1, d / 900);
    const stage = this.stage.name;
    const roll = r.f();
    let kind;
    if (stage === 'FARMYARD') {
      kind = roll < 0.3 ? 'fence' : roll < 0.5 ? 'crate' : roll < 0.65 ? 'mud' : roll < 0.8 ? 'haystack' : 'knife';
    } else if (stage === 'BARN') {
      kind = roll < 0.22 ? 'fence' : roll < 0.4 ? 'crate' : roll < 0.55 ? 'swinger' : roll < 0.7 ? 'knife' : roll < 0.85 ? 'haystack' : 'mud';
    } else {
      kind = roll < 0.25 ? 'oven' : roll < 0.45 ? 'knife' : roll < 0.6 ? 'crate' : roll < 0.75 ? 'swinger' : roll < 0.88 ? 'mud' : 'fence';
    }
    const x = this.nextSpawnX;
    this.spawnPreset(kind, x, 0);
    // A corn trail often follows a fence or crate, rewarding the jump.
    if ((kind === 'fence' || kind === 'crate') && r.f() < 0.65) {
      for (let i = 0; i < 3; i++) this.spawnPreset('corn', x + 40 + i * 44, 0);
    }
    if (r.f() < 0.16 + diff * 0.1) this.spawnPreset('feather', x + 260, 0);
    const gap = 340 + r.range(0, 200) - diff * 40;
    this.nextSpawnX = x + Math.max(300, gap);
  }

  // Haystack the turkey overlaps right now (hide spot), if any.
  haystackAt(box) {
    for (const o of this.obstacles) {
      if (o.kind !== 'haystack') continue;
      if (box.x + box.w > o.x - o.w / 2 && box.x < o.x + o.w / 2) return o;
    }
    return null;
  }

  update(dt, scroll) {
    this.time += dt;
    this.distancePx += scroll * dt;
    this.distanceM = this.distancePx / CONFIG.PX_PER_M;

    while (this.nextSpawnX < this.distancePx + 1500) this.spawnNext();

    for (const o of this.obstacles) {
      o.x -= scroll * dt;
      o.t += dt;
      if (o.kind === 'knife') {
        // The knife only drops once Gus is close enough to see the telegraph:
        // a knife that falls a screen away would be gone before he arrives.
        if (o.state === 'warn' && o.t > 0.15 && o.x < 820) {
          o.state = 'fall';
          o.vy = 60;
        } else if (o.state === 'fall') {
          o.vy += 2600 * dt;
          o.y += o.vy * dt;
          if (o.y >= CONFIG.GROUND_Y - o.h + 14) {
            o.y = CONFIG.GROUND_Y - o.h + 14;
            o.state = 'stuck';
            o.t = 0;
          }
        } else if (o.state === 'stuck' && o.t > 1.4) {
          o.dead = true;
        }
      } else if (o.kind === 'swinger') {
        // Pendulum physics: a ~2.2 s swing across the turkey's path.
        const g = 3750;
        const len = o.len || 460;
        o.angleV += (-g / len) * Math.sin(o.angle) * dt;
        o.angle += o.angleV * dt;
        o.angleV *= 0.999;
      }
    }
    // Drop what scrolled off the left edge.
    this.obstacles = this.obstacles.filter((o) => o.x > -260 && !o.dead);

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 900 * dt;
      p.life -= dt;
      p.rot += p.vr * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  burst(x, y, n, color, spread = 260) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x,
        y,
        vx: (this.rng.f() - 0.5) * spread * 2,
        vy: -this.rng.f() * 380 - 60,
        life: 0.5 + this.rng.f() * 0.5,
        rot: this.rng.f() * 6,
        vr: (this.rng.f() - 0.5) * 12,
        color,
        size: 4 + this.rng.f() * 6,
      });
    }
  }

  static overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // Hitbox of one obstacle (smaller than the drawing, for fairness).
  static hitbox(o) {
    if (o.kind === 'fence' || o.kind === 'crate') {
      return { x: o.x - o.w / 2 + 8, y: o.y - o.h + 6, w: o.w - 16, h: o.h - 6 };
    }
    if (o.kind === 'mud') {
      return { x: o.x - o.w / 2, y: o.y - 12, w: o.w, h: 12 };
    }
    if (o.kind === 'oven') {
      return { x: o.x - o.w / 2 + 10, y: o.y - o.h + 8, w: o.w - 20, h: o.h - 8 };
    }
    if (o.kind === 'knife') {
      const tip = o.state === 'stuck' ? 26 : 40;
      return { x: o.x - 11, y: o.y + o.h - tip, w: 22, h: tip };
    }
    if (o.kind === 'swinger') {
      const len = o.len || 460;
      const bx = o.x + Math.sin(o.angle) * len;
      const by = o.anchorY + Math.cos(o.angle) * len;
      return { x: bx - 13, y: by - 6, w: 26, h: 96 };
    }
    if (o.kind === 'corn' || o.kind === 'feather') {
      return { x: o.x - o.w / 2, y: o.y - o.h / 2, w: o.w, h: o.h };
    }
    return { x: o.x - o.w / 2, y: o.y - o.h, w: o.w, h: o.h };
  }
}

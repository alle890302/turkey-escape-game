// Gus the turkey — player physics: run, jump, double jump, dash, hide.
import { CONFIG } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 300; // fixed screen position; the world scrolls past him
    this.y = CONFIG.GROUND_Y;
    this.vy = 0;
    this.w = 64;
    this.h = 78;
    this.onGround = true;
    this.jumps = 0;
    this.dashT = 0;
    this.dashCd = 0;
    this.hidden = false;
    this.hideT = 0;
    this.invulnT = 0;
    this.mudT = 0;
    this.runPhase = 0;
    this.hurtT = 0;
  }

  get groundY() {
    return CONFIG.GROUND_Y;
  }

  // Collision box is smaller than the sprite, so near misses feel fair.
  get box() {
    return {
      x: this.x - this.w * 0.32,
      y: this.y - this.h * 0.92,
      w: this.w * 0.64,
      h: this.h * 0.88,
    };
  }

  get speedMul() {
    if (this.hidden) return 0;
    if (this.mudT > 0) return 0.55;
    return 1;
  }

  jump() {
    if (this.hidden) return false;
    if (this.onGround) {
      this.vy = CONFIG.JUMP_V;
      this.onGround = false;
      this.jumps = 1;
      return true;
    }
    if (this.jumps < 2) {
      this.vy = CONFIG.DOUBLE_JUMP_V;
      this.jumps = 2;
      return true;
    }
    return false;
  }

  dash() {
    if (this.hidden || this.dashCd > 0) return false;
    this.dashT = CONFIG.DASH_TIME;
    this.dashCd = CONFIG.DASH_COOLDOWN;
    return true;
  }

  // Hide only works while overlapping a haystack (the world tells us).
  tryHide(canHide) {
    if (!canHide || !this.onGround) return false;
    this.hidden = true;
    this.hideT = 0;
    return true;
  }

  unhide() {
    this.hidden = false;
    this.hideT = 0;
  }

  hurt() {
    if (this.invulnT > 0) return false;
    this.invulnT = CONFIG.INVULN_S;
    this.hurtT = 0.35;
    this.unhide();
    return true;
  }

  update(dt, input) {
    if (this.dashCd > 0) this.dashCd -= dt;
    if (this.invulnT > 0) this.invulnT -= dt;
    if (this.mudT > 0) this.mudT -= dt;
    if (this.hurtT > 0) this.hurtT -= dt;
    if (this.hidden) this.hideT += dt;

    if (!this.hidden) {
      // Holding Down near a haystack hides Gus; releasing it pops him out.
      if (input.down && this.canHide) this.tryHide(true);
      this.runPhase += dt * (this.onGround ? 14 : 6);
    } else if (!input.down) {
      this.unhide();
    }

    if (this.dashT > 0) this.dashT -= dt;

    // Gravity and ground.
    this.vy += CONFIG.GRAVITY * dt;
    this.y += this.vy * dt;
    if (this.y >= this.groundY) {
      this.y = this.groundY;
      this.vy = 0;
      this.onGround = true;
      this.jumps = 0;
    } else {
      this.onGround = false;
    }
  }
}

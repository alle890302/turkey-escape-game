// The farmer — chase / search / lunge AI. He is screen pressure, not a timer:
// he gains when Gus slows down or gets hit, and loses ground when Gus runs clean.
import { CONFIG } from './config.js';

export const FARMER_STATES = {
  CHASE: 'chase',
  SEARCH: 'search',
  POKE: 'poke',
  LUNGE: 'lunge',
  STUMBLE: 'stumble',
};

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 60;
    this.y = CONFIG.GROUND_Y;
    this.w = 76;
    this.h = 108;
    this.state = FARMER_STATES.CHASE;
    this.stateT = 0;
    this.pressure = 0;
    this.walkPhase = 0;
    this.bubble = null; // '?' while searching, '!' when he spots Gus
    this.targetHay = null;
    this.lungeCd = 2.0;
  }

  get box() {
    return {
      x: this.x - this.w * 0.36,
      y: this.y - this.h * 0.94,
      w: this.w * 0.72,
      h: this.h * 0.9,
    };
  }

  get catchX() {
    return this.x + this.w * 0.5;
  }

  // A hit knocks him back and resets his pressure — Gus earns breathing room.
  stumbleBack(px) {
    this.x = Math.max(20, this.x - px);
    this.pressure = Math.max(0, this.pressure - 0.5);
    this.state = FARMER_STATES.STUMBLE;
    this.stateT = 0.6;
    this.bubble = null;
  }

  update(dt, turkey, worldSpeed, hiding, hayX) {
    this.stateT += dt;
    if (this.lungeCd > 0) this.lungeCd -= dt;
    this.walkPhase += dt * 10;

    if (this.state === FARMER_STATES.STUMBLE) {
      if (this.stateT >= 0.6) {
        this.state = FARMER_STATES.CHASE;
        this.stateT = 0;
      }
      return;
    }

    // Hiding flips him into search mode: he walks to the haystack and pokes it.
    if (hiding && this.state !== FARMER_STATES.SEARCH && this.state !== FARMER_STATES.POKE) {
      this.state = FARMER_STATES.SEARCH;
      this.stateT = 0;
      this.targetHay = hayX;
      this.bubble = '?';
      return;
    }
    if (!hiding && (this.state === FARMER_STATES.SEARCH || this.state === FARMER_STATES.POKE)) {
      // Gus slipped out: the farmer is fooled, loses the trail, falls back.
      this.state = FARMER_STATES.CHASE;
      this.stateT = 0;
      this.bubble = null;
      this.pressure = Math.max(0, this.pressure - 0.35);
      this.x = Math.max(20, this.x - 90);
      return;
    }

    if (this.state === FARMER_STATES.SEARCH) {
      // Walk toward the haystack, then poke it after a beat.
      const dir = Math.sign(this.targetHay - this.x) || 1;
      this.x += dir * 170 * dt;
      if (Math.abs(this.targetHay - this.x) < 60 || this.stateT > 2.2) {
        this.state = FARMER_STATES.POKE;
        this.stateT = 0;
        this.bubble = '!';
      }
      return;
    }

    if (this.state === FARMER_STATES.POKE) {
      // The poke itself is resolved by the game (hit if Gus is still hidden).
      if (this.stateT > 0.5) {
        this.state = FARMER_STATES.CHASE;
        this.stateT = 0;
        this.bubble = null;
        this.x = Math.max(20, this.x - 60);
      }
      return;
    }

    // CHASE: he runs in place against the scrolling world and gains only a
    // little — the chase tightens slowly (pressure), faster when Gus is
    // slowed by mud, and a dash pulls Gus away from him.
    this.pressure = Math.min(1, this.pressure + dt * 0.025);
    let gain = 26 + this.pressure * 90;
    if (turkey.mudT > 0) gain += 70;
    if (turkey.dashT > 0) gain -= 320;
    this.x += gain * dt;
    // He never quite catches Gus by walking — the lunge is the threat.
    const cap = turkey.x - CONFIG.FARMER_LUNGE_RANGE;
    if (this.x > cap) this.x = cap;

    // Lunge when he is in range, Gus is on the ground, and the cooldown is up.
    // The '!' bubble + a short crouch telegraph it, so a jump or dash beats it.
    // A hidden turkey cannot be lunged at — hiding is what breaks the chase.
    if (
      this.lungeCd <= 0 &&
      !turkey.hidden &&
      turkey.x - this.x <= CONFIG.FARMER_LUNGE_RANGE + 10 &&
      turkey.onGround
    ) {
      this.state = FARMER_STATES.LUNGE;
      this.stateT = 0;
      this.lungeCd = 2.6;
      this.bubble = '!';
    }
  }

  updateLunge(dt, turkey) {
    // Gus ducked into a haystack mid-lunge: the farmer pulls up, fooled.
    if (turkey.hidden) {
      this.state = FARMER_STATES.CHASE;
      this.stateT = 0;
      this.bubble = null;
      return;
    }
    // 0.12 s crouch (telegraph), then a fast 0.2 s dash at Gus.
    if (this.stateT > 0.12) {
      this.x += CONFIG.FARMER_LUNGE_SPEED * dt;
    }
    if (this.stateT > 0.32) {
      this.state = FARMER_STATES.CHASE;
      this.stateT = 0;
      this.bubble = null;
    }
  }
}

// GOBBLE RUN — game loop, state machine, collisions, scoring, self-test.
// States: title -> play <-> pause -> caught | escaped -> (restart) play.
import { CONFIG, runSpeed } from './config.js';
import { Rng } from './random.js';
import { Turkey } from './turkey.js';
import { Farmer, FARMER_STATES } from './farmer.js';
import { World } from './world.js';
import { Sfx } from './audio.js';
import { Input } from './input.js';
import { drawScene, drawTitle, drawEnd, drawPause } from './render.js';
import { applyShot } from './shots.js';

const BEST_KEY = 'gobble-run-best-m';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input();
    this.sfx = new Sfx();
    this.rng = new Rng(1337);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.world = new World(this.rng);
    this.state = 'title';
    this.score = 0;
    this.corn = 0;
    this.feathers = 0;
    this.lives = CONFIG.LIVES;
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch (e) {
      this.best = 0;
    }
    this.time = 0;
    this.shakeT = 0;
    this.spottedT = 0;
    this.hideHintT = 0;
    this.shotMode = false;
    this.prevFarmerState = FARMER_STATES.CHASE;
    this.hissCd = 0;
    this.last = 0;
    this.input.attach(canvas);
    window.addEventListener('gobble-unlock', () => this.sfx.ensure());
  }

  saveBest() {
    if (this.world.distanceM > this.best) {
      this.best = this.world.distanceM;
      try {
        window.localStorage.setItem(BEST_KEY, String(Math.floor(this.best)));
      } catch (e) {
        /* storage unavailable */
      }
    }
  }

  startGame() {
    this.rng = new Rng((Date.now() % 100000) + 7);
    this.world = new World(this.rng);
    this.turkey.reset();
    this.farmer.reset();
    this.score = 0;
    this.corn = 0;
    this.feathers = 0;
    this.lives = CONFIG.LIVES;
    this.state = 'play';
    this.shakeT = 0;
    this.spottedT = 0;
    this.hideHintT = 0;
    this.prevFarmerState = FARMER_STATES.CHASE;
    this.sfx.ensure();
    this.sfx.gobble();
  }

  hit(reason) {
    if (this.turkey.invulnT > 0 || this.state !== 'play') return;
    if (!this.turkey.hurt()) return;
    this.lives -= 1;
    this.shakeT = 0.4;
    this.sfx.thud();
    this.sfx.sting();
    this.world.burst(this.turkey.x, this.turkey.y - 50, 26, '#8a5a2b');
    this.world.burst(this.turkey.x, this.turkey.y - 50, 10, '#ffffff');
    this.farmer.stumbleBack(170);
    if (this.lives <= 0) {
      this.state = 'caught';
      this.saveBest();
      this.sfx.sting();
    }
  }

  collect(o) {
    if (o.taken) return;
    o.taken = true;
    if (o.kind === 'corn') {
      this.corn += 1;
      this.sfx.chime();
      this.world.burst(o.x, o.y, 8, '#ffd23d', 120);
    } else {
      this.feathers += 1;
      this.sfx.featherChime();
      this.world.burst(o.x, o.y, 12, '#ffffff', 140);
    }
  }

  updatePlay(dt) {
    const turkey = this.turkey;
    const farmer = this.farmer;
    const world = this.world;

    // Hide spot under Gus right now.
    const hay = world.haystackAt(turkey.box);
    turkey.canHide = !!hay;
    if (hay && !turkey.hidden && this.input.down) {
      turkey.tryHide(true);
      this.sfx.gobble();
    }
    if (hay && !turkey.hidden) this.hideHintT = 0.6;

    // Scroll speed: base by distance, slowed by mud, boosted by dash.
    let scroll = runSpeed(world.distanceM) * turkey.speedMul;
    if (turkey.dashT > 0) scroll += 420;

    for (const a of this.input.drain()) {
      if (a === 'jump') {
        if (turkey.jump()) this.sfx.tone(500, 0.07, 'sine', 0.18, 700);
      } else if (a === 'dash') {
        // A dash bursts Gus forward: the farmer loses ground, and for the
        // dash itself he is too fast to grab.
        if (turkey.dash()) {
          this.sfx.whoosh();
          this.farmer.x = Math.max(20, this.farmer.x - 60);
        }
      } else if (a === 'pause') {
        this.state = 'pause';
        return;
      } else if (a === 'mute') {
        this.sfx.toggleMute();
      }
    }

    turkey.update(dt, this.input);
    world.update(dt, scroll);

    // Farmer AI.
    const hayX = hay ? hay.x : turkey.x;
    if (farmer.state === FARMER_STATES.LUNGE) {
      farmer.updateLunge(dt, turkey);
    } else {
      farmer.update(dt, turkey, scroll, turkey.hidden, hayX);
    }
    // Transitions the player must feel.
    if (farmer.state === FARMER_STATES.LUNGE && this.prevFarmerState !== FARMER_STATES.LUNGE) {
      this.spottedT = 1.0;
      this.sfx.heartbeat();
    }
    if (farmer.state === FARMER_STATES.POKE && this.prevFarmerState !== FARMER_STATES.POKE) {
      if (turkey.hidden) this.hit('poke');
    }
    this.prevFarmerState = farmer.state;

    // Knife whoosh as it starts to fall; oven hiss when close.
    for (const o of world.obstacles) {
      if (o.kind === 'knife' && o.state === 'fall' && !o.whooshed) {
        o.whooshed = true;
        this.sfx.whoosh();
      }
    }
    this.hissCd -= dt;
    const nearOven = world.obstacles.some((o) => o.kind === 'oven' && Math.abs(o.x - turkey.x) < 260);
    if (nearOven && this.hissCd <= 0) {
      this.hissCd = 1.4;
      this.sfx.hiss();
    }

    // Collisions.
    const box = turkey.box;
    for (const o of world.obstacles) {
      if (o.taken) continue;
      const hb = World.hitbox(o);
      if (o.kind === 'corn' || o.kind === 'feather') {
        if (World.overlaps(box, hb)) this.collect(o);
        continue;
      }
      if (o.kind === 'mud') {
        if (World.overlaps(box, hb)) turkey.mudT = 0.6;
        continue;
      }
      if (o.kind === 'haystack') continue;
      if (World.overlaps(box, hb)) this.hit(o.kind);
    }
    // Farmer contact: lunge or a plain catch. A hidden turkey cannot be
    // caught — the farmer must poke the haystack to find him (see POKE) —
    // and a dashing turkey is too fast to grab.
    if (
      !turkey.hidden &&
      turkey.dashT <= 0 &&
      (farmer.state === FARMER_STATES.LUNGE || farmer.catchX >= turkey.x - 20)
    ) {
      if (World.overlaps(box, farmer.box)) this.hit('farmer');
    }

    if (this.spottedT > 0) this.spottedT -= dt;
    if (this.hideHintT > 0) this.hideHintT -= dt;
    if (this.shakeT > 0) this.shakeT -= dt;

    // Score follows distance + pickups.
    this.score = Math.floor(world.distanceM) * 10 + this.corn * 100 + this.feathers * 500;

    // Escape: the forest gate at 1200 m.
    if (world.distanceM >= CONFIG.ESCAPE_M) {
      this.state = 'escaped';
      this.saveBest();
      this.sfx.fanfare();
    }
  }

  update(dt) {
    this.time += dt;
    if (this.state === 'play') {
      this.updatePlay(dt);
      return;
    }
    const actions = this.input.drain();
    for (const a of actions) {
      if (a === 'mute') this.sfx.toggleMute();
      if (this.state === 'title' && (a === 'start' || a === 'jump' || a === 'click')) {
        this.startGame();
      } else if (this.state === 'pause' && (a === 'pause' || a === 'start' || a === 'jump')) {
        this.state = 'play';
      } else if ((this.state === 'caught' || this.state === 'escaped') && (a === 'restart' || a === 'start' || a === 'click' || a === 'jump')) {
        this.startGame();
      }
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CONFIG.W, CONFIG.H);
    if (this.state === 'title') drawTitle(ctx, this, this.time);
    else if (this.state === 'play' || this.state === 'pause') {
      drawScene(ctx, this, this.time);
      if (this.state === 'pause') drawPause(ctx);
    } else if (this.state === 'caught') drawEnd(ctx, this, this.time, false);
    else if (this.state === 'escaped') drawEnd(ctx, this, this.time, true);
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
    this.last = now;
    if (!this.shotMode) this.update(dt);
    this.render();
    window.requestAnimationFrame((n) => this.frame(n));
  }

  run() {
    this.last = performance.now();
    window.requestAnimationFrame((n) => this.frame(n));
  }
}

// ---------------------------------------------------------------- self-test
// ?selftest=1 runs scripted transitions against the real objects and reports
// PASS/FAIL into the DOM (read with --dump-dom) and the console.
function selftest(game) {
  const lines = [];
  const check = (name, ok) => {
    lines.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  };
  const step = (n) => {
    for (let i = 0; i < n; i++) game.update(1 / 60);
  };
  try {
    check('starts at title', game.state === 'title');
    game.startGame();
    check('start -> play', game.state === 'play');
    step(90);
    check('runs and gains distance', game.world.distanceM > 1);
    check('farmer chases behind', game.farmer.x < game.turkey.x);
    // Jump.
    const y0 = game.turkey.y;
    game.turkey.jump();
    step(10);
    check('jump leaves the ground', game.turkey.y < y0);
    step(90);
    check('lands back on the ground', game.turkey.onGround);
    // Double jump.
    game.turkey.jump();
    step(6);
    game.turkey.jump();
    check('double jump works', game.turkey.jumps === 2);
    step(90);
    // Hide in a haystack.
    game.world.obstacles = [];
    const hay = game.world.spawnPreset('haystack', game.turkey.x + 20, 0);
    game.input.down = true;
    step(3);
    check('hides in haystack', game.turkey.hidden);
    // Farmer searches while Gus hides.
    step(30);
    check('farmer searches the haystack', game.farmer.state === 'search' || game.farmer.state === 'poke');
    game.input.down = false;
    step(3);
    check('unhides when Down released', !game.turkey.hidden);
    // Hit: lose a life, farmer stumbles back.
    const lives0 = game.lives;
    game.turkey.invulnT = 0;
    game.hit('test');
    check('hit costs a life', game.lives === lives0 - 1);
    check('farmer stumbles back after a hit', game.farmer.state === 'stumble');
    // Caught at zero lives.
    game.turkey.invulnT = 0;
    game.hit('test');
    game.turkey.invulnT = 0;
    game.hit('test');
    check('zero lives -> caught', game.state === 'caught');
    // Restart from the end screen.
    game.input.queue.push('restart');
    step(2);
    check('restart returns to play', game.state === 'play');
    // Escape at 1200 m.
    game.world.distancePx = 1199 * CONFIG.PX_PER_M;
    game.world.distanceM = 1199;
    step(120);
    check('1200 m -> escaped', game.state === 'escaped');
    // Farmer lunges when close.
    game.startGame();
    game.farmer.x = game.turkey.x - 140;
    game.farmer.lungeCd = 0;
    step(30);
    check('farmer lunges in range', game.farmer.state === 'lunge' || game.farmer.x > game.turkey.x - 140);
    // Deterministic world: same seed, same first spawns.
    const w1 = new World(new Rng(42));
    const w2 = new World(new Rng(42));
    w1.update(1, 300);
    w2.update(1, 300);
    check(
      'seeded world is deterministic',
      w1.obstacles.length === w2.obstacles.length &&
        w1.obstacles.every((o, i) => o.kind === w2.obstacles[i].kind && Math.abs(o.x - w2.obstacles[i].x) < 0.001),
    );
  } catch (e) {
    lines.push(`FAIL exception: ${e.message}`);
    console.log(`FAIL exception: ${e.message}`);
  }
  const failed = lines.some((l) => l.startsWith('FAIL'));
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = lines.join('\n');
  document.body.appendChild(pre);
  document.title = failed ? 'SELFTEST FAIL' : 'SELFTEST PASS';
  console.log(failed ? 'SELFTEST FAIL' : 'SELFTEST PASS');
}

function boot() {
  const canvas = document.getElementById('game');
  // Surface page errors into the DOM so headless --dump-dom can see them.
  window.addEventListener('error', (e) => {
    const pre = document.createElement('pre');
    pre.id = 'pageerror';
    pre.textContent = `PAGEERROR ${e.message} @ ${e.filename}:${e.lineno}`;
    document.body.appendChild(pre);
    document.title = 'PAGEERROR';
  });
  const game = new Game(canvas);
  window.__game = game;
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    // Screenshot mode: the frame is the game canvas alone, no page chrome.
    const hint = document.getElementById('hint');
    if (hint) hint.style.display = 'none';
  }
  if (params.get('selftest') === '1') {
    // Run synchronously on load: headless --dump-dom captures the DOM as
    // soon as the page loads, so no timer may separate boot from the test.
    selftest(game);
    game.run();
    return;
  }
  if (shot) {
    applyShot(game, shot);
    game.run();
    return;
  }
  game.run();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

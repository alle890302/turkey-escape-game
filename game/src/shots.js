// Deterministic screenshot states (?shot=start|play|kitchen|end).
// Each builds one frozen frame of the real game so the screenshots are
// true renders of the game's own code, taken in a browser.
import { CONFIG } from './config.js';

export function applyShot(game, name) {
  const { world, turkey, farmer } = game;
  game.shotMode = true;
  if (name === 'start') {
    game.state = 'title';
    game.time = 3.2;
    return;
  }
  if (name === 'play') {
    // Mid-farmyard run: Gus mid-jump over a fence, corn ahead, farmer close.
    game.state = 'play';
    game.time = 5.0;
    world.distancePx = 190 * CONFIG.PX_PER_M;
    world.distanceM = 190;
    world.obstacles = [];
    world.nextSpawnX = 999999;
    turkey.x = 300;
    turkey.y = CONFIG.GROUND_Y - 120;
    turkey.vy = -220;
    turkey.onGround = false;
    turkey.jumps = 1;
    turkey.runPhase = 2.4;
    world.spawnPreset('fence', 430, 0);
    world.spawnPreset('corn', 560, 0);
    world.spawnPreset('corn', 604, 0);
    world.spawnPreset('corn', 648, 0);
    world.spawnPreset('haystack', 820, 0);
    world.spawnPreset('fence', 1050, 0);
    farmer.x = 150;
    farmer.state = 'chase';
    farmer.bubble = null;
    farmer.lungeCd = 2;
    game.score = 2840;
    game.corn = 6;
    game.lives = 3;
    return;
  }
  if (name === 'kitchen') {
    // Kitchen stage: oven glowing, knife falling, farmer lunging with '!'.
    game.state = 'play';
    game.time = 8.0;
    world.distancePx = 920 * CONFIG.PX_PER_M;
    world.distanceM = 920;
    world.obstacles = [];
    world.nextSpawnX = 999999;
    turkey.x = 300;
    turkey.y = CONFIG.GROUND_Y;
    turkey.onGround = true;
    turkey.runPhase = 1.2;
    turkey.dashT = 0.1;
    const oven = world.spawnPreset('oven', 560, 0);
    oven.t = 0.4;
    const knife = world.spawnPreset('knife', 860, 0);
    knife.state = 'fall';
    knife.y = 240;
    knife.vy = 400;
    knife.t = 0.8;
    world.spawnPreset('corn', 700, 0);
    world.spawnPreset('swinger', 1080, 0);
    farmer.x = 170;
    farmer.state = 'lunge';
    farmer.stateT = 0.05;
    farmer.bubble = '!';
    farmer.lungeCd = 2;
    game.score = 9310;
    game.corn = 14;
    game.lives = 2;
    game.spottedT = 0.6;
    return;
  }
  if (name === 'end') {
    // Escaped ending: forest gate, score breakdown, restart prompt.
    game.state = 'escaped';
    game.time = 2.0;
    world.distancePx = 1200 * CONFIG.PX_PER_M;
    world.distanceM = 1200;
    game.score = 13400;
    game.corn = 18;
    game.feathers = 2;
    game.lives = 2;
    return;
  }
  game.state = 'title';
}

// GOBBLE RUN — tuning, stages and palette. One clear job: numbers, not logic.
export const CONFIG = {
  W: 1280,
  H: 720,
  GROUND_Y: 600,
  // Turkey runs right; the world scrolls left. 1 metre = 30 world pixels.
  PX_PER_M: 30,
  ESCAPE_M: 1200,
  BASE_SPEED: 300,
  SPEED_PER_M: 0.32,
  MAX_SPEED: 560,
  GRAVITY: 2400,
  JUMP_V: -880,
  DOUBLE_JUMP_V: -760,
  DASH_SPEED: 920,
  DASH_TIME: 0.22,
  DASH_COOLDOWN: 1.6,
  LIVES: 3,
  INVULN_S: 1.5,
  HIDE_POKE_S: 2.0,
  // Farmer pressure: his chase gain grows slowly over the run (see farmer.js).
  FARMER_LUNGE_RANGE: 150,
  FARMER_LUNGE_SPEED: 620,
  STAGES: [
    { name: 'FARMYARD', from: 0, to: 400, sky: ['#ffb347', '#ff8c42', '#e86a92'], ground: '#7a5230', grass: '#5d8a3c', accent: '#d94f30' },
    { name: 'BARN', from: 400, to: 800, sky: ['#8a5a3b', '#5d3a2e', '#3a2430'], ground: '#4a3226', grass: '#6b4a2f', accent: '#f2a541' },
    { name: 'KITCHEN', from: 800, to: 1200, sky: ['#3d2b4f', '#7a3b4f', '#c65a3c'], ground: '#6e4a3a', grass: '#8a6a4a', accent: '#ff7a2f' },
  ],
  PALETTE: {
    turkeyBody: '#8a5a2b',
    turkeyDark: '#6b4423',
    turkeyTail: '#c65a2e',
    turkeyTail2: '#e8a33d',
    turkeyWattle: '#d92b2b',
    farmerShirt: '#c0392b',
    farmerOveralls: '#2e5fa3',
    farmerHat: '#e8c96a',
    corn: '#ffd23d',
    feather: '#ffffff',
    hay: '#e8c96a',
    hayDark: '#c9a94f',
    ovenGlow: '#ff7a2f',
    knife: '#dfe6ea',
  },
};

export function stageAt(distanceM) {
  for (const s of CONFIG.STAGES) {
    if (distanceM >= s.from && distanceM < s.to) return s;
  }
  return CONFIG.STAGES[CONFIG.STAGES.length - 1];
}

export function runSpeed(distanceM) {
  return Math.min(
    CONFIG.MAX_SPEED,
    CONFIG.BASE_SPEED + distanceM * CONFIG.SPEED_PER_M,
  );
}

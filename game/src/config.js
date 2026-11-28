// Gobble's Great Escape — tuning, stages and palette.
// One job: every number the rest of the game reads, in one place.

export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const STEP = 1 / 60;

export const TURKEY = {
  width: 64,
  height: 56,
  runSpeed: 300,
  dashSpeed: 560,
  dashTime: 0.22,
  dashCooldown: 1.1,
  jumpSpeed: 860,
  gravity: 1700,
  maxFall: 900,
  hideTime: 0.4,
};

export const FARMER = {
  width: 72,
  height: 96,
  chaseSpeed: 255,
  searchSpeed: 60,
  lungeSpeed: 430,
  lungeRange: 130,
  tripChance: 0.0016,
  tripTime: 1.4,
};

// Distance (metres) where each act of the escape begins. The farmyard gives
// way to the barn, then to the farmhouse kitchen, then to the open window.
export const STAGES = [
  { name: 'The Farmyard', from: 0, to: 300, sky: '#f7c873', ground: '#b5772e', grass: '#7a9a3d' },
  { name: 'The Barn', from: 300, to: 650, sky: '#e89a52', ground: '#8a5a28', grass: '#6b7f33' },
  { name: 'The Kitchen', from: 650, to: 1000, sky: '#d97b4f', ground: '#9c6b4f', grass: '#5d6b2f' },
];

export const ESCAPE_DISTANCE = 1000;
export const START_LIVES = 3;
export const SCORE_CORN = 50;
export const SCORE_FEATHER = 10;
export const SCORE_METRE = 1;

export const PALETTE = {
  turkeyBody: '#8a5a2b',
  turkeyWing: '#6e4520',
  turkeyHead: '#c98d4b',
  turkeyWattle: '#c0392b',
  turkeyBeak: '#e67e22',
  feather: '#d9a05b',
  farmerShirt: '#4a7fb5',
  farmerOveralls: '#33507a',
  farmerHat: '#e8c15a',
  farmerSkin: '#e8b88a',
  hay: '#e0b64f',
  knife: '#dfe6ea',
  oven: '#5b5f66',
  fire: '#ff7b24',
  corn: '#f4c542',
  text: '#3a2410',
  panel: '#fff3d6',
};

// Spawn pacing per stage: seconds between hazard spawns, and how fast the
// world scrolls when the turkey runs at full tilt.
export const STAGE_TUNING = [
  { hazardGap: 1.9, knifeRate: 0, ovenRate: 0, pumpkinRate: 0.25 },
  { hazardGap: 1.5, knifeRate: 0, ovenRate: 0, pumpkinRate: 0.5 },
  { hazardGap: 1.15, knifeRate: 1.3, ovenRate: 1.0, pumpkinRate: 0.2 },
];

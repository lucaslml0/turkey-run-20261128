// The deterministic screenshot scenes behind ?shot=start|play|end|kitchen.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot (jump the fence or pumpkin
// ahead, grab corn when it is safe, duck into hay when the farmer closes
// in), so every frame is what a short game really looks like and the same
// seed always gives the same frame.

import { EVENT_OVER, KIND_FENCE, KIND_KNIFE, KIND_OVEN, KIND_PUMPKIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { STEP } from './config.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 24;
const KITCHEN_SECONDS = 70;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

function dangerAhead(state, lookAhead) {
  const t = state.turkey;
  for (const it of state.items) {
    if (!it.active) continue;
    if (it.kind !== KIND_FENCE && it.kind !== KIND_PUMPKIN && it.kind !== KIND_OVEN && it.kind !== KIND_KNIFE) continue;
    // A wide oven must be jumped later than a narrow fence: the whole
    // obstacle has to pass under the turkey while it is still high.
    const ahead = it.kind === KIND_OVEN ? 100 : lookAhead;
    const dx = it.x - (t.x + t.width);
    if (dx > -10 && dx < ahead) {
      // A falling knife is dodged by keeping running, not by stopping
      // underneath it; fences and pumpkins are jumped.
      if (it.kind === KIND_KNIFE) return { jump: false, move: 1 };
      if (t.onGround) return { jump: true, move: 1 };
      return { jump: false, move: 1 };
    }
  }
  return null;
}

function autopilot(state, cautious) {
  const t = state.turkey;
  const f = state.farmer;
  // Jump late, not early: the hazard should arrive mid-jump, while the
  // turkey is high, not at the end of the arc as it comes back down.
  const danger = dangerAhead(state, cautious ? 170 : 150);
  if (danger) return danger;
  // The farmer is breathing down the turkey's neck: dash for it.
  const gap = t.x - (f.x + 72);
  if (gap < 110 && t.dashCooldown <= 0) return { jump: false, move: 1, dash: true };
  // Drift toward the nearest corn ahead when it is safe; never chase
  // corn that has already passed — the farmer is behind, not ahead.
  let corn = null;
  for (const it of state.items) {
    if (it.active && it.kind === 'corn' && it.x > t.x && (corn === null || it.x < corn.x)) corn = it;
  }
  if (corn && corn.y > t.y - 20) return { jump: false, move: 1 };
  return { jump: false, move: 1 };
}

/**
 * Set `world` to the named scene (start, play, end or kitchen; any other
 * name is start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'kitchen') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.attract(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'end' ? END_LIMIT_SECONDS : name === 'kitchen' ? KITCHEN_SECONDS : PLAY_SECONDS;
  const cautious = name !== 'end';
  for (let i = 0; i < seconds / STEP; i += 1) {
    // The end scene's turkey is a hurried one: it never jumps and never
    // dashes, so the fences and the farmer catch up with it in the end.
    const act = name === 'end' ? { jump: false, move: 1 } : autopilot(world.state, cautious);
    const events = world.step(STEP, act.move, act.jump, !!act.dash, false);
    if (events & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}

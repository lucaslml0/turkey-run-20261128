// The world: the turkey, the farmer, the hazards and the pickups.
// One job: advance the escape one fixed step at a time and report events.
//
// The farmer has three minds: CHASE (run the turkey down), SEARCH (the
// turkey is hidden in a haystack — look around, puzzled), and LUNGE (close
// enough to make a grab). He also trips over his own boots now and then,
// because a farmer who never trips is no fun at all.

import { ESCAPE_DISTANCE, FARMER, GROUND_Y, SCORE_CORN, SCORE_FEATHER, SCORE_METRE, STAGES, STAGE_TUNING, START_LIVES, STEP, TURKEY } from './config.js';
import { makeRng, range } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_SPOTTED = 16;
export const EVENT_HIDDEN = 32;

export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';
export const KIND_FENCE = 'fence';
export const KIND_PUDDLE = 'puddle';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_KNIFE = 'knife';
export const KIND_OVEN = 'oven';
export const KIND_HAY = 'hay';

export function stageIndexFor(distance) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (distance >= STAGES[i].from) return i;
  }
  return 0;
}

export function createWorld(seed) {
  const rng = makeRng(seed || 20261128);
  const state = freshState();

  function freshState() {
    return {
      time: 0,
      distance: 0,
      score: 0,
      lives: START_LIVES,
      stage: 0,
      over: false,
      escaped: false,
      cause: '',
      turkey: {
        x: 320, y: GROUND_Y - TURKEY.height, vx: 0, vy: 0,
        width: TURKEY.width, height: TURKEY.height,
        onGround: true, hidden: false, hideTimer: 0,
        dashTimer: 0, dashCooldown: 0, invuln: 0, runPhase: 0, facing: 1,
      },
      farmer: {
        x: 60, y: GROUND_Y - FARMER.height, mode: 'chase',
        width: FARMER.width, height: FARMER.height,
        searchTimer: 0, tripTimer: 0, lungeTimer: 0, stepPhase: 0,
        spotted: false,
      },
      items: [],
      spawnTimer: 1.2,
      knifeTimer: 2.5,
      ovenTimer: 3.0,
      gap: 260,
      best: 0,
      message: '',
      messageTimer: 0,
    };
  }

  function reset() {
    const keep = state.best;
    Object.assign(state, freshState());
    state.best = keep;
    seedHaystacks();
  }

  // A couple of haystacks are always lying around to duck behind.
  function seedHaystacks() {
    for (let i = 0; i < 3; i += 1) {
      state.items.push({
        kind: KIND_HAY, x: 700 + i * 420 + range(rng, 0, 120), y: GROUND_Y - 62,
        width: 110, height: 62, active: true, solid: false, bob: 0,
      });
    }
  }

  function spawnHazard() {
    const tuning = STAGE_TUNING[state.stage];
    const roll = rng();
    const x = 1320;
    if (roll < 0.3) {
      state.items.push({ kind: KIND_FENCE, x, y: GROUND_Y - 54, width: 34, height: 54, active: true, solid: true, bob: 0 });
    } else if (roll < 0.5) {
      state.items.push({ kind: KIND_PUDDLE, x, y: GROUND_Y - 10, width: 130, height: 10, active: true, solid: false, bob: 0 });
    } else if (roll < 0.5 + tuning.pumpkinRate * 0.3) {
      state.items.push({ kind: KIND_PUMPKIN, x, y: GROUND_Y - 44, width: 46, height: 44, active: true, solid: true, bob: 0, spin: 0 });
    } else if (rng() < 0.55) {
      state.items.push({ kind: KIND_CORN, x, y: GROUND_Y - 60 - range(rng, 0, 70), width: 34, height: 34, active: true, solid: false, bob: rng() * 6 });
    } else {
      state.items.push({ kind: KIND_FEATHER, x, y: GROUND_Y - 70 - range(rng, 0, 60), width: 30, height: 26, active: true, solid: false, bob: rng() * 6 });
    }
    if (rng() < 0.4) {
      state.items.push({ kind: KIND_HAY, x: x + 260, y: GROUND_Y - 62, width: 110, height: 62, active: true, solid: false, bob: 0 });
    }
  }

  function spawnKnife() {
    // Aimed a little ahead of the turkey: keep running and it lands
    // behind you; stop, and it lands on you.
    const tx = state.turkey.x + state.turkey.width / 2 + range(rng, 60, 220);
    state.items.push({
      kind: KIND_KNIFE, x: tx, y: -90, width: 26, height: 84,
      active: true, solid: true, bob: 0, speed: 430 + state.stage * 40, spin: 0,
    });
  }

  function spawnOven() {
    state.items.push({
      kind: KIND_OVEN, x: 1320, y: GROUND_Y - 100, width: 100, height: 100,
      active: true, solid: true, bob: 0, flame: 0,
    });
  }

  function overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  function hurtTurkey(cause) {
    if (state.turkey.invuln > 0 || state.over) return 0;
    state.lives -= 1;
    state.turkey.invuln = 2.0;
    state.turkey.hidden = false;
    // A hit knocks the turkey backwards, toward the farmer.
    state.turkey.x = Math.max(8, state.turkey.x - 70);
    state.message = cause;
    state.messageTimer = 1.6;
    state.farmer.mode = 'chase';
    state.farmer.spotted = true;
    if (state.lives <= 0) {
      state.over = true;
      state.cause = cause;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  // Advance the world one fixed step. `move` is -1, 0 or 1; `jump`, `dash`
  // and `hide` are edge intents. Returns an event bitmask.
  function step(dt, move, jump, dash, hide) {
    if (state.over) return EVENT_OVER;
    let events = 0;
    const t = state.turkey;
    const f = state.farmer;
    state.time += dt;
    const stage = stageIndexFor(state.distance);
    if (stage !== state.stage) {
      state.stage = stage;
      state.message = stage === 1 ? 'Into the barn — mind the pumpkins!' : 'The kitchen! Dodge the oven and the knives!';
      state.messageTimer = 2.2;
    }
    const tuning = STAGE_TUNING[state.stage];

    // --- Turkey movement ---
    const inPuddle = state.items.some((it) => it.active && it.kind === KIND_PUDDLE && overlaps(t, it));
    const speed = t.dashTimer > 0 ? TURKEY.dashSpeed : TURKEY.runSpeed * (inPuddle ? 0.55 : 1);
    t.vx = move * speed;
    if (move !== 0) t.facing = move;
    t.x += t.vx * dt;
    // The turkey never runs off the right edge: past x=520 the world
    // scrolls under it instead, and the farmer is scrolled with it.
    t.x = Math.max(8, Math.min(520, t.x));
    if (jump && t.onGround && !t.hidden) {
      t.vy = -TURKEY.jumpSpeed;
      t.onGround = false;
    }
    if (dash && t.dashCooldown <= 0 && t.dashTimer <= 0) {
      t.dashTimer = TURKEY.dashTime;
      t.dashCooldown = TURKEY.dashCooldown;
      events |= 0; // main.js plays the sound from the intent itself
    }
    t.dashTimer = Math.max(0, t.dashTimer - dt);
    t.dashCooldown = Math.max(0, t.dashCooldown - dt);
    t.vy = Math.min(TURKEY.maxFall, t.vy + TURKEY.gravity * dt);
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y - TURKEY.height) {
      t.y = GROUND_Y - TURKEY.height;
      t.vy = 0;
      t.onGround = true;
    } else {
      t.onGround = false;
    }
    t.runPhase += dt * (Math.abs(t.vx) / 40 + 4);
    t.invuln = Math.max(0, t.invuln - dt);

    // Hiding: ducking in a haystack breaks the farmer's line of sight.
    const inHay = state.items.some((it) => it.active && it.kind === KIND_HAY && overlaps(t, it));
    if (hide && inHay && t.onGround) {
      if (!t.hidden) events |= EVENT_HIDDEN;
      t.hidden = true;
      t.hideTimer = TURKEY.hideTime;
    }
    if (!inHay) t.hidden = false;
    t.hideTimer = Math.max(0, t.hideTimer - dt);

    // Distance and score tick up as the turkey runs right (kept fractional;
    // the HUD floors it for display).
    const forward = Math.max(0, t.vx) * dt;
    state.distance += forward / 28;
    state.score += (forward / 28) * SCORE_METRE;
    state.best = Math.max(state.best, state.score);

    // --- Spawning ---
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnHazard();
      state.spawnTimer = tuning.hazardGap * (0.8 + rng() * 0.5);
    }
    if (state.stage >= 2) {
      state.knifeTimer -= dt;
      if (state.knifeTimer <= 0) {
        spawnKnife();
        state.knifeTimer = tuning.knifeRate * (0.9 + rng() * 0.6);
      }
      state.ovenTimer -= dt;
      if (state.ovenTimer <= 0) {
        spawnOven();
        state.ovenTimer = 4.2 + rng() * 2.0;
      }
    }

    // --- Items: scroll, bob, fall, collide ---
    // The world scrolls only as fast as the turkey runs right: stand still
    // and the farm stands still with you (and the farmer gains on you).
    const scroll = t.vx > 0 ? t.vx : 0;
    for (const it of state.items) {
      if (!it.active) continue;
      if (it.kind === KIND_KNIFE) {
        it.y += it.speed * dt;
        it.spin += dt * 9;
        if (it.y > GROUND_Y + 40) it.active = false;
      } else {
        it.x -= scroll * dt;
        if (it.kind === KIND_PUMPKIN) {
          it.spin = (it.spin || 0) + dt * 6;
          it.x -= 20 * dt;
        }
        if (it.kind === KIND_OVEN) it.flame += dt * 8;
        if (it.kind === KIND_CORN || it.kind === KIND_FEATHER) it.bob += dt * 3;
      }
      if (it.x < -220) it.active = false;
      if (!it.active) continue;
      if ((it.kind === KIND_CORN || it.kind === KIND_FEATHER) && overlaps(t, it)) {
        it.active = false;
        state.score += it.kind === KIND_CORN ? SCORE_CORN : SCORE_FEATHER;
        events |= EVENT_PICKUP;
      } else if (it.kind === KIND_FENCE && overlaps(t, it)) {
        // Only a low turkey trips: a jump that clears the fence's top
        // rail by a little is a clean jump.
        if (t.y + TURKEY.height > it.y + 30) {
          events |= hurtTurkey('Tripped over a fence!');
        }
      } else if ((it.kind === KIND_PUMPKIN || it.kind === KIND_OVEN) && overlaps(t, it)) {
        if (t.y + TURKEY.height > it.y + 24) {
          events |= hurtTurkey(it.kind === KIND_OVEN ? 'Singed by the oven!' : 'Flattened by a pumpkin!');
        }
      } else if (it.kind === KIND_KNIFE && overlaps(t, it)) {
        events |= hurtTurkey('Dodged too late — the carving knife!');
      }
    }
    state.items = state.items.filter((it) => it.active);

    // --- Farmer AI ---
    state.gap = t.x - (f.x + FARMER.width);
    if (f.tripTimer > 0) {
      f.tripTimer -= dt;
      f.x -= scroll * dt; // the world scrolls past a face-planted farmer too
    } else if (t.hidden) {
      if (f.mode !== 'search') {
        f.mode = 'search';
        f.searchTimer = 2.6;
      }
      f.searchTimer -= dt;
      f.x += FARMER.searchSpeed * dt * (rng() < 0.5 ? 1 : -1) * 0.4;
      f.x -= scroll * dt; // the world scrolls past a searching farmer too
      if (f.searchTimer <= 0) {
        f.mode = 'chase';
        f.spotted = false;
      }
    } else {
      if (f.mode !== 'chase' && f.mode !== 'lunge') {
        f.mode = 'chase';
        events |= EVENT_SPOTTED;
      }
      const gap = state.gap;
      if (gap < FARMER.lungeRange && gap > -20 && f.lungeTimer <= 0) {
        f.mode = 'lunge';
        f.lungeTimer = 0.55;
      }
      let fSpeed = FARMER.chaseSpeed + state.stage * 16 + Math.max(0, 120 - gap) * 0.35;
      // Rubber-band: a farmer left far behind finds a second wind.
      if (gap > 300) fSpeed += (gap - 300) * 1.2;
      if (f.mode === 'lunge') {
        fSpeed = FARMER.lungeSpeed;
        f.lungeTimer -= dt;
        if (f.lungeTimer <= 0) f.mode = 'chase';
      }
      // The farmer runs through the same scrolling world as the turkey:
      // he only gains ground when he outruns the scroll.
      f.x += (fSpeed - scroll) * dt;
      f.stepPhase += dt * 9;
      if (rng() < FARMER.tripChance) {
        f.tripTimer = FARMER.tripTime;
        state.message = 'The farmer tripped over his own boots!';
        state.messageTimer = 1.4;
      }
    }
    f.x = Math.max(-40, Math.min(f.x, 1240));
    // A chasing farmer never runs past the turkey: if he reaches it, that
    // is a catch, not an overtake.
    if ((f.mode === 'chase' || f.mode === 'lunge') && !t.hidden) f.x = Math.min(f.x, t.x + 20);
    f.spotted = f.mode !== 'search';

    // Caught?
    if (overlaps(t, f) && t.invuln <= 0 && !t.hidden) {
      state.over = true;
      state.escaped = false;
      state.cause = 'Caught by Farmer Barnaby!';
      events |= EVENT_OVER;
    }

    // Escaped?
    if (state.distance >= ESCAPE_DISTANCE) {
      state.over = true;
      state.escaped = true;
      state.cause = 'Out the kitchen window — free!';
      events |= EVENT_ESCAPED | EVENT_OVER;
    }

    if (state.messageTimer > 0) state.messageTimer -= dt;
    return events;
  }

  // The attract mode behind the title screen: the farm idles along, the
  // turkey paces and the farmer loiters, but nobody gets caught.
  function attract(dt) {
    state.time += dt;
    state.turkey.runPhase += dt * 6;
    state.turkey.x = 320 + Math.sin(state.time * 0.7) * 30;
    state.farmer.x = 90;
    state.farmer.stepPhase += dt * 3;
    for (const it of state.items) {
      if (!it.active) continue;
      it.x -= 40 * dt;
      if (it.x < -220) it.active = false;
    }
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnHazard();
      state.spawnTimer = 2.2;
    }
  }

  reset();
  return { state, reset, step, attract };
}

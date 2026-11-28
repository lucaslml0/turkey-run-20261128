// Gobble's Great Escape — entry point.
// One job: own the loop, the screens and the wiring between input, world,
// audio and render. The game itself lives in world.js and render.js.

import { STEP, VIEW } from './config.js';
import { createWorld, EVENT_ESCAPED, EVENT_HIDDEN, EVENT_HIT, EVENT_OVER, EVENT_PICKUP, EVENT_SPOTTED } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { render, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 20261128);

const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();

let screen = SCREEN_TITLE;
let best = 0;
let accumulator = 0;
let last = performance.now();

if (shot) {
  const staged = stageShot(shot, world);
  screen = staged.screen;
  best = staged.best;
  render(ctx, screen, world.state, best);
  if (statusEl) statusEl.textContent = shot === 'end' ? 'Game over screen' : shot === 'start' ? 'Title screen' : 'Gameplay';
} else {
  requestAnimationFrame(frame);
}

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function startGame() {
  world.reset();
  screen = SCREEN_PLAY;
  audio.unlock();
  audio.startMusic();
  audio.gobble();
  setStatus('The turkey is running! Escape the farmer!');
}

function backToTitle() {
  world.reset();
  screen = SCREEN_TITLE;
  audio.stopMusic();
  setStatus("Gobble's Great Escape — press Enter or click Start to play.");
}

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  const pressed = input.consume();

  if (pressed.any) audio.unlock();

  if (screen === SCREEN_TITLE) {
    // Idle farmyard behind the title panel (attract mode: nobody gets caught).
    world.attract(STEP);
    const clickedStart = pressed.clicked && pressed.pointerX >= 490 && pressed.pointerX <= 790 && pressed.pointerY >= 392 && pressed.pointerY <= 450;
    const keyboardStart = pressed.any && !pressed.clicked;
    if (clickedStart || keyboardStart) startGame();
  } else if (screen === SCREEN_OVER) {
    const clickedAgain = pressed.clicked && pressed.pointerX >= 490 && pressed.pointerX <= 790 && pressed.pointerY >= 414 && pressed.pointerY <= 470;
    if (clickedAgain || (pressed.any && (input.left || input.right))) {
      startGame();
    } else if (pressed.any) {
      startGame();
    }
  } else {
    accumulator += elapsed;
    let steps = 0;
    while (accumulator >= STEP && steps < 5) {
      accumulator -= STEP;
      steps += 1;
      const move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const events = world.step(STEP, move, pressed.jump, pressed.dash, input.hide);
      if (pressed.jump) audio.jump();
      if (pressed.dash) audio.dash();
      pressed.jump = false;
      pressed.dash = false;
      if (events & EVENT_PICKUP) audio.pickup();
      if (events & EVENT_HIT) audio.hurt();
      if (events & EVENT_SPOTTED) audio.spotted();
      if (events & EVENT_HIDDEN) audio.gobble();
      if (events & EVENT_ESCAPED) {
        audio.win();
        setStatus('Escaped! Gobble is free!');
      }
      if (events & EVENT_OVER) {
        screen = SCREEN_OVER;
        best = Math.max(best, world.state.score);
        audio.stopMusic();
        if (world.state.escaped) audio.win();
        else audio.lose();
        setStatus(world.state.escaped ? 'Escaped!' : 'Caught! Press R to run again.');
        break;
      }
    }
    if (world.state.farmer.mode === 'chase' && Math.floor(world.state.time * 2) !== Math.floor((world.state.time - elapsed) * 2)) {
      audio.stomp();
    }
    if (world.state.stage >= 2 && Math.random() < 0.01) audio.sizzle();
  }

  render(ctx, screen, world.state, best);
}

// M mutes, R restarts from the end screen, Enter starts from the title.
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyM') {
    const muted = audio.toggleMute();
    setStatus(muted ? 'Sound off' : 'Sound on');
  }
  if (event.code === 'KeyR' && screen === SCREEN_OVER) startGame();
  if (event.code === 'Escape' && screen === SCREEN_PLAY) backToTitle();
});

setStatus("Gobble's Great Escape — a turkey, a farmer, and one Thanksgiving dinner to dodge.");

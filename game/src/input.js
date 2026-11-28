// Keyboard + mouse + touch input, one job: turn raw events into the
// handful of intents the world understands (left, right, jump, hide, dash,
// any click) and remember where the pointer is for menu buttons.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    left: false,
    right: false,
    jump: false,
    hide: false,
    dash: false,
    pointerX: 0,
    pointerY: 0,
    pointerDown: false,
    clicked: false,
    // Edge-triggered intents: set on keydown / pointerdown, consumed by main.
    jumpPressed: false,
    dashPressed: false,
    anyPressed: false,
  };

  function refresh() {
    state.left = keys.has('ArrowLeft') || keys.has('KeyA');
    state.right = keys.has('ArrowRight') || keys.has('KeyD');
    state.hide = keys.has('ArrowDown') || keys.has('KeyS');
  }

  function onKeyDown(event) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'ArrowUp' || event.code === 'KeyW' || event.code === 'Space') {
      state.jumpPressed = true;
      state.anyPressed = true;
    }
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight' || event.code === 'KeyX') {
      state.dashPressed = true;
      state.anyPressed = true;
    }
    if (event.code === 'Enter' || event.code === 'KeyR') state.anyPressed = true;
    refresh();
  }

  function onKeyUp(event) {
    keys.delete(event.code);
    refresh();
  }

  function pointerPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onPointerDown(event) {
    const pos = pointerPos(event);
    state.pointerX = pos.x;
    state.pointerY = pos.y;
    state.pointerDown = true;
    state.clicked = true;
    state.jumpPressed = true;
    state.anyPressed = true;
  }

  function onPointerMove(event) {
    const pos = pointerPos(event);
    state.pointerX = pos.x;
    state.pointerY = pos.y;
  }

  function onPointerUp() {
    state.pointerDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  state.consume = function consume() {
    const pressed = {
      jump: state.jumpPressed,
      dash: state.dashPressed,
      any: state.anyPressed,
      clicked: state.clicked,
      pointerX: state.pointerX,
      pointerY: state.pointerY,
    };
    state.jumpPressed = false;
    state.dashPressed = false;
    state.anyPressed = false;
    state.clicked = false;
    return pressed;
  };

  return state;
}

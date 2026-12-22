// Keyboard and mouse input. Keys: WASD / arrows drive, Shift drifts,
// Space uses the item, P or Esc pauses, R restarts, Enter starts.
// Mouse: click buttons; hold on the road to steer toward the pointer and
// accelerate; hold the on-screen DRIFT button, tap ITEM.
'use strict';
const Input = {
  left: false, right: false, up: false, down: false,
  drift: false, itemPressed: false,
  mouseDown: false, mouseX: 0, mouseY: 0,
  driftButton: false,
  steer() {
    let s = (this.right ? 1 : 0) - (this.left ? 1 : 0);
    if (s === 0 && this.mouseDown && G.state === 'race' && !onButton(this.mouseX, this.mouseY)) {
      s = clamp((this.mouseX - G.W / 2) / 260, -1, 1);
      if (Math.abs(s) < 0.12) s = 0;
    }
    return s;
  },
  gas() {
    return this.up || (this.mouseDown && G.state === 'race' && !onButton(this.mouseX, this.mouseY));
  },
  brake() { return this.down; },
  drifting() { return this.drift || this.driftButton; },
};
// Clickable rectangles registered by the HUD each frame: {id,x,y,w,h}
G.buttons = [];
function onButton(x, y) {
  return G.buttons.some((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
}
function buttonAt(x, y) {
  return G.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
}

function initInput(canvas) {
  const keyMap = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ShiftLeft: 'drift', ShiftRight: 'drift',
  };
  addEventListener('keydown', (e) => {
    if (keyMap[e.code]) { Input[keyMap[e.code]] = true; e.preventDefault(); }
    if (e.code === 'Space') { Input.itemPressed = true; e.preventDefault(); }
    if (e.code === 'Enter') pressButton('start');
    if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
    if (e.code === 'KeyR' && G.state !== 'menu') startRace();
    AudioSys.unlock();
  });
  addEventListener('keyup', (e) => {
    if (keyMap[e.code]) Input[keyMap[e.code]] = false;
  });
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (G.W / r.width),
      y: (e.clientY - r.top) * (G.H / r.height),
    };
  };
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e);
    Input.mouseDown = true; Input.mouseX = p.x; Input.mouseY = p.y;
    AudioSys.unlock();
    const b = buttonAt(p.x, p.y);
    if (b) {
      if (b.id === 'drift') Input.driftButton = true;
      else pressButton(b.id);
    }
  });
  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    Input.mouseX = p.x; Input.mouseY = p.y;
  });
  addEventListener('mouseup', () => {
    Input.mouseDown = false;
    Input.driftButton = false;
  });
  canvas.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    const p = toGame(t);
    Input.mouseDown = true; Input.mouseX = p.x; Input.mouseY = p.y;
    AudioSys.unlock();
    const b = buttonAt(p.x, p.y);
    if (b) { if (b.id === 'drift') Input.driftButton = true; else pressButton(b.id); }
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    const p = toGame(e.touches[0]);
    Input.mouseX = p.x; Input.mouseY = p.y;
    e.preventDefault();
  }, { passive: false });
  addEventListener('touchend', () => { Input.mouseDown = false; Input.driftButton = false; });
}
function pressButton(id) {
  if (id === 'start' && (G.state === 'menu' || G.state === 'results')) startRace();
  else if (id === 'again' && G.state === 'results') startRace();
  else if (id === 'item' && G.state === 'race') Input.itemPressed = true;
  else if (id === 'pause') togglePause();
  else if (id === 'resume' && G.paused) togglePause();
  else if (id === 'restart' && G.paused) { G.paused = false; startRace(); }
}
function togglePause() {
  if (G.state === 'race' || G.state === 'countdown') {
    G.paused = !G.paused;
    AudioSys.blip(G.paused ? 320 : 520, 0.09);
  }
}

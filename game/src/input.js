// input.js — keyboard and mouse hands on the stick.
// One job: turn keys and pointer position into flight controls.
import { clamp } from './plane.js';

export function createInput(canvas) {
  const keys = new Set();
  const pointer = { x: 0, y: 0, active: false, down: false };
  const pressed = new Set();

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!keys.has(key)) pressed.add(key);
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    pointer.active = true;
  });
  canvas.addEventListener('pointerdown', () => { pointer.down = true; pressed.add('mouse-drop'); });
  window.addEventListener('pointerup', () => { pointer.down = false; });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    pressed.add(event.deltaY < 0 ? 'wheel-up' : 'wheel-down');
  }, { passive: false });

  function readControls() {
    let roll = 0;
    let pitch = 0;
    let throttleDelta = 0;
    if (keys.has('a') || keys.has('arrowleft')) roll -= 1;
    if (keys.has('d') || keys.has('arrowright')) roll += 1;
    if (keys.has('arrowup')) pitch -= 1;
    if (keys.has('arrowdown')) pitch += 1;
    if (keys.has('w')) throttleDelta += 1;
    if (keys.has('s')) throttleDelta -= 1;
    if (keys.has('shift')) throttleDelta += 1.6;
    if (keys.has('control')) throttleDelta -= 1.6;
    if (pointer.active && roll === 0) roll = clamp(pointer.x * 1.25, -1, 1);
    if (pointer.active && pitch === 0) pitch = clamp(-pointer.y * 1.1, -1, 1);
    return { roll, pitch, throttleDelta };
  }

  function consumePressed() {
    const out = new Set(pressed);
    pressed.clear();
    return out;
  }

  return { keys, pointer, readControls, consumePressed };
}

export const CONTROL_LINES = [
  'MOUSE or A/D — bank and turn',
  'ARROWS — climb / dive',
  'W / S or wheel — throttle',
  'SPACE / click — drop mail sack',
  'G gear · F flaps · P pause · R restart',
];

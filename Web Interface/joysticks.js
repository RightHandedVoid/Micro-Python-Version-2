// lowk all of this was written by Claude
// @ts-nocheck
import { ControlState } from './control_state.js';

const clamp = (num, min, max) => Math.min(Math.max(num, min), max);

const JOYSTICK_SIZE = 200;
const HANDLE_SIZE = 50;
const CENTER = JOYSTICK_SIZE / 2 - HANDLE_SIZE / 2; // 75 — neutral offset, element-local
const MAX_OFFSET = JOYSTICK_SIZE - HANDLE_SIZE;     // 150 — max travel, element-local

/**
 * Wires up one joystick. Owns its own drag state; writes to ControlState[key].
 * Returns { update, reset } so callers (blur handlers, mode changes, etc.)
 * can force neutral without touching internals.
 */
function createJoystick(joystick, handle, key) {
  let isDragging = false;
  let touchId = null;

  function writeState(x, y) {
    ControlState[key] = { X: x, Y: y };
  }

  // LIVE TRACKING ONLY.
  // Called exclusively with real pointer coordinates in *client* space.
  function update(clientX, clientY) {
    const rect = joystick.getBoundingClientRect();
    const radius = (rect.width - handle.offsetWidth) / 2;  // the one number

    const dx = clamp(clientX - (rect.left + rect.width / 2), -radius, radius);
    const dy = clamp(clientY - (rect.top + rect.height / 2), -radius, radius);

    handle.style.transform =
      `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;

    writeState(
      Math.round((-dx / radius) * 100),
      Math.round((-dy / radius) * 100)
    );
  }

  // NEUTRAL.
  // No event. No coordinates. No rect. No clamping. Cannot emit a nonzero command.
  // Also ends any in-progress drag, so it is safe to call from anywhere, at any time.
  function reset() {
    isDragging = false;
    touchId = null;
    handle.style.transform = '';   // CSS re-centers it. No math involved.
    handle.style.cursor = 'grab';
    writeState(0, 0);
  }

  // --- mouse -----------------------------------------------------------
  // mousedown on the handle; move/up on document so dragging outside the
  // 200px box still tracks, and releasing outside still releases.

  handle.addEventListener('mousedown', () => {
    isDragging = true;
    handle.style.cursor = 'grabbing';
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    update(e.clientX, e.clientY);
  });

  document.addEventListener('mouseup', () => {
    if (!isDragging) return;
    reset();
  });

  // --- touch -----------------------------------------------------------

  handle.addEventListener('touchstart', (e) => {
    e.preventDefault()

    if (isDragging) return; // this stick already owns a finger
    isDragging = true;
    touchId = e.changedTouches[0].identifier;
  }, { passive: false });

  document.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    for (const touch of e.changedTouches) {
      if (touch.identifier === touchId) {
        e.preventDefault()
        update(touch.clientX, touch.clientY);
      }
    }
  }, { passive: false });

  // Compare identifier FIRST, then reset — safe because reset() reads
  // nothing from the touch.
  function endTouch(e) {
    if (!isDragging) return;
    for (const touch of e.changedTouches) {
      if (touch.identifier === touchId) {
        reset();
        return;
      }
    }
  }

  document.addEventListener('touchend', endTouch);
  document.addEventListener('touchcancel', endTouch); // iOS steals touches; treat as release

  reset(); // initial neutral: centers the handle and zeroes ControlState

  return { update, reset };
}

export const stick1 = createJoystick(
  document.getElementById('joystick1'),
  document.getElementById('handle1'),
  'Joystick_1'
);

export const stick2 = createJoystick(
  document.getElementById('joystick2'),
  document.getElementById('handle2'),
  'Joystick_2'
);
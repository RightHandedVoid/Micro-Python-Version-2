// @ts-nocheck
import { sendToWS } from './script.js';

const joystick1 = document.getElementById('joystick1');
const joystick2 = document.getElementById('joystick2');

const handle1 = document.getElementById('handle1');
const handle2 = document.getElementById('handle2');

const joystickSize = 200;
const handleSize = 50;
const center = joystickSize / 2 - handleSize / 2;

let isDragging1 = false;
let isDragging2 = false;

let touchId1 = null;
let touchId2 = null;


function updateJoystick(joystick, handle, event, isTouch) {
  const rect = joystick.getBoundingClientRect();
  let x;
  let y;

  if (isTouch) {
    let touchlist = event.touches;

    x = touchlist[0].clientX;
    y = touchlist[0].clientY;
  } else {
    x = event.clientX;
    y = event.clientY;
  };

  let nX = x - rect.left - handleSize / 2
  let nY = y - rect.top - handleSize / 2

  const clampedX = Math.max(0, Math.min(joystickSize - handleSize, nX));
  const clampedY = Math.max(0, Math.min(joystickSize - handleSize, nY));

  handle.style.left = clampedX + 'px';
  handle.style.top = clampedY + 'px';


  const motorSpeedY = Math.round(((center - clampedY) / center) * 100);
  const motorSpeedX = Math.round(((center - clampedX) / center) * 100);

  if (joystick.id == "joystick1") {
    sendToWS({"Joystick_1": {"X": motorSpeedX, "Y": motorSpeedY}});
  }
  else if (joystick.id == "joystick2") {
    sendToWS({"Joystick_2": {"X": motorSpeedX, "Y": motorSpeedY}});
  };
}


document.addEventListener("touchmove", (e) => {
  for (let touch of e.changedTouches) {
    if (isDragging1 && touch.identifier === touchId1) {
      updateJoystick(joystick1, handle1, { touches: [touch] }, true);
    }
    if (isDragging2 && touch.identifier === touchId2) {
      updateJoystick(joystick2, handle2, { touches: [touch] }, true);
    }
  }
}, { passive: false });

document.addEventListener("touchend", (e) => {
  for (let touch of e.changedTouches) {
    if (touch.identifier === touchId1) {
      isDragging1 = false;
      touchId1 = null;

      handle1.style.cursor = 'grab';
      handle1.style.left = center + 'px';
      handle1.style.top = center + 'px';

      updateJoystick(joystick1, handle1, { touches: [touch] }, true);
    }
    if (touch.identifier === touchId2) {
      isDragging2 = false;
      touchId2 = null;

      handle2.style.cursor = 'grab';
      handle2.style.left = center + 'px';
      handle2.style.top = center + 'px';

      updateJoystick(joystick2, handle2, { touches: [touch] }, true);
    }
  }
});

handle1.addEventListener("touchstart", (e) => {
  isDragging1 = true;
  touchId1 = e.changedTouches[0].identifier;
}, { passive: false });

handle2.addEventListener("touchstart", (e) => {
  isDragging2 = true;
  touchId2 = e.changedTouches[0].identifier;
}, { passive: false });

handle1.addEventListener('mousedown', (e) => {
  isDragging1 = true;
  handle1.style.cursor = 'grabbing';
});

handle2.addEventListener('mousedown', (e) => {
  isDragging2 = true;
  handle2.style.cursor = 'grabbing';
});

joystick1.addEventListener('mousemove', (e) => {
  if (isDragging1) {
    updateJoystick(joystick1, handle1, e, false);
  }
});

joystick2.addEventListener('mousemove', (e) => {
  if (isDragging2) {
    updateJoystick(joystick2, handle2, e, false);
  }
});

joystick1.addEventListener('mouseup', () => {
  isDragging1 = false;
  handle1.style.cursor = 'grab';
  handle1.style.left = center + 'px';
  handle1.style.top = center + 'px';

  updateJoystick(joystick1, handle1, { touches: [touch] }, true);
});

joystick2.addEventListener('mouseup', () => {
  isDragging2 = false;
  handle2.style.cursor = 'grab';
  handle2.style.left = center + 'px';
  handle2.style.top = center + 'px';

  updateJoystick(joystick2, handle2, { touches: [touch] }, true);
});

handle1.style.left = center + 'px';
handle1.style.top = center + 'px';
handle2.style.left = center + 'px';
handle2.style.top = center + 'px';
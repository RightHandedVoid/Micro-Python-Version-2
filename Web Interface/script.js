// @ts-nocheck
import { ControlState } from './control_state.js';
import { stick1, stick2 } from './joysticks.js';

const GLOBAL_EOL = "\n";
let WebSocketInstance = null;
let lastControlState = null;

const teleopButton = document.getElementById('teleopButton');
const autoButton = document.getElementById('autoButton');
const websocketConnect = document.getElementById('websocketConnect');
const websocketDisconnect = document.getElementById('websocketDisconnect');
const logDiv = document.getElementById('log');
const robotPercentDisplay = document.getElementById('robot-percent');
const robotVoltageDisplay = document.getElementById("robot-voltage");
const mechanismButton = document.getElementById("mechanism-button");
const driverStationState = document.getElementById("driver-state");

function appendToLog(text) {
  logDiv.textContent += text;
  logDiv.scrollTop = logDiv.scrollHeight;
}

function clearLog() {
  logDiv.textContent = "";
  logDiv.scrollTop = 0;
};

function sendToWS(msg) {
  if (WebSocketInstance && WebSocketInstance.readyState === WebSocket.OPEN) {
    if (JSON.stringify(msg) != lastControlState) {
      WebSocketInstance.send(JSON.stringify(msg));
      lastControlState = JSON.stringify(msg);
    };

    console.log(`Tried sending ${msg} to WebSocket\n`);
  }
};

window.addEventListener('blur', () => {
  stick1.reset();
  stick2.reset();
});

window.addEventListener('resize', () => {
  stick1.reset();
  stick2.reset();
});

document.addEventListener('visibilitychange', () => {
  stick1.reset();
  stick2.reset();
});

mechanismButton.addEventListener('click', async () => {
  ControlState.Mechanism = !ControlState.Mechanism;

  appendToLog("Activating Mechanism!" + GLOBAL_EOL);
});

teleopButton.addEventListener('click', async () => {
  ControlState.Teleoperation = true
  ControlState.Autonomous = false;

  driverStationState.textContent = "Teleoperation";

  appendToLog("Activating Teleoperated Mode!" + GLOBAL_EOL);
});

autoButton.addEventListener('click', async () => {
  ControlState.Teleoperation = false;
  ControlState.Autonomous = true;

  driverStationState.textContent = "Autonomous";

  appendToLog("Activating Autonomous Mode!" + GLOBAL_EOL);
});

websocketConnect.addEventListener('click', async () => {
  WebSocketInstance = new WebSocket(`ws://${window.location.host}/`);

  WebSocketInstance.addEventListener('open', (event) => {
    appendToLog("Connected to the WebSocket!" + GLOBAL_EOL);
  });

  WebSocketInstance.addEventListener('message', (event) => {
    // { "t": "telem", "soc": self.get_state_of_charge() }

    try {
      const m = JSON.parse(event.data);

      if (m.t === "telem") {
        robotPercentDisplay.textContent = `${(m.soc * 100)}%`;
        robotVoltageDisplay.textContent = `${m.v}V`;
        
      } else {
        appendToLog(event.data + GLOBAL_EOL);

      }

    } catch (_) { /* ignore malformed */ }
  });

  WebSocketInstance.addEventListener('error', (error) => {
    appendToLog(error.message + GLOBAL_EOL);
  });

  WebSocketInstance.addEventListener('close', (event) => {
    appendToLog("Disconnected from the WebSocket!" + GLOBAL_EOL);

    websocketConnect.disabled = false;
    websocketDisconnect.disabled = true;
  });

  websocketConnect.disabled = true;
  websocketDisconnect.disabled = false;

  driverStationState.textContent = "Connected";
});

websocketDisconnect.addEventListener('click', async () => {
  stick1.reset();
  stick2.reset();

  ControlState.Teleoperation = false;
  ControlState.Autonomous = false;

  sendToWS(ControlState);

  if (WebSocketInstance && WebSocketInstance.readyState === WebSocket.OPEN) {
    WebSocketInstance.close();

    appendToLog("Disconnected from the WebSocket!" + GLOBAL_EOL);
  };

  websocketConnect.disabled = false;
  websocketDisconnect.disabled = true;

  driverStationState.textContent = "Disconnected";
});

setInterval(() => sendToWS(ControlState), 50);

export {
  ControlState
};
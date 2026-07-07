// @ts-nocheck
import { SerialConnection } from "./serial_con.js";

const GLOBAL_EOL = "\n";

// Initialize your custom Serial Connection class
const SerialConnectionInstance = new SerialConnection();
let WebSocketInstance = null;

// DOM Elements
const connectSerialBtn = document.getElementById('connectSerialBtn');
const connectWsBtn = document.getElementById('connectWebSocketBtn');
const disconnectBtn = document.getElementById('disconnectBtn');
const configBtn = document.getElementById('configureBtn');

const configPanel = document.getElementById('configPanel');

const pilotPanel = document.getElementById('pilotPanel');
const websocketIP = document.getElementById('websocketIP');
const websocketConnect = document.getElementById('websocketConnect');

const passwordSender = document.getElementById('passwordSender');
const espPassword = document.getElementById('espPassword');
const sendPasswordBtn = document.getElementById('sendPasswordBtn');

const networkSender = document.getElementById('networkSender');
const networkSSID = document.getElementById('networkSSID');
const networkPassword = document.getElementById('networkPassword');
const sendNetworkBtn = document.getElementById('sendNetworkBtn');

const logDiv = document.getElementById('log');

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
    WebSocketInstance.send(JSON.stringify(msg));
    console.log(`Tried sending ${msg} to WebSocket\n`);
  }
};

// Override the UseData method of the class to handle incoming ESP32 data natively
SerialConnectionInstance._UseData = function (decoded_value) {
  try {
    let decoded_json = JSON.parse(decoded_value);

    if (decoded_json.IP_ADDR) {
      appendToLog(`Received ${decoded_json.IP_ADDR} from ESP32!` + GLOBAL_EOL)
    };
  }
  catch (err) {
    appendToLog(decoded_value + GLOBAL_EOL);
    console.log(decoded_value);
  }
};

if ('serial' in navigator) {
  navigator.serial.addEventListener("disconnect", (event) => {
    configBtn.disabled = true;
    console.log("Device was disconnected:", event.target);
  });
}

// Connect to the ESP32-C6 using the class instance
connectSerialBtn.addEventListener('click', async () => {
  await SerialConnectionInstance._CreateSerialConnection();

  if (SerialConnectionInstance._WEB_SERIAL_CONNECTED) {
    await SerialConnectionInstance._SendData({ "IP_GET": true });
    appendToLog(`Asked ESP32 for it\'s IP\n`);

    connectWsBtn.disabled = true;
    configBtn.disabled = false;
  }
});

websocketConnect.addEventListener('click', async () => {
  let websocket_ip = websocketIP.value;
  if (websocket_ip == "") return;

  WebSocketInstance = new WebSocket(`ws://${websocket_ip}:8080`);

  WebSocketInstance.addEventListener('open', (event) => {
    appendToLog("Connected to the WebSocket!" + GLOBAL_EOL);
  });

  WebSocketInstance.addEventListener('message', (event) => {
    appendToLog(event.data + GLOBAL_EOL)
  });

  WebSocketInstance.addEventListener('error', (error) => {
    appendToLog(error.message + GLOBAL_EOL);
  });

  WebSocketInstance.addEventListener('close', (event) => {
    appendToLog("Disconnected from the WebSocket!" + GLOBAL_EOL);
  });
});

connectWsBtn.addEventListener('click', async () => {
  if (pilotPanel.hidden) pilotPanel.hidden = false;

  connectSerialBtn.disabled = true;
  configBtn.disabled = true;
});

disconnectBtn.addEventListener('click', async () => {
  await SerialConnectionInstance._DisconnectSerialConnection();

  if (connectSerialBtn.disabled) connectSerialBtn.disabled = false;
  if (connectWsBtn.disabled) connectWsBtn.disabled = false;
  
  if (!configBtn.disabled) configBtn.disabled = true;
  if (!configPanel.hidden) configPanel.hidden = true;
  if (!pilotPanel.hidden) pilotPanel.hidden = true;

  clearLog();
});

configBtn.addEventListener('click', async () => {
  configPanel.hidden = !configPanel.hidden;
});

// Send authentication password to the ESP32-C6
sendPasswordBtn.addEventListener('click', async () => {
  let password = espPassword.value;

  if (password === "") {
    return;
  }

  if (SerialConnectionInstance._WEB_SERIAL_CONNECTED) {
    await SerialConnectionInstance._SendData({ "AUTH_PASSWORD": password });

    appendToLog(`Sent Password to ESP32-C6: ${password}\n`);

    passwordSender.hidden = true;
  } else {
    appendToLog("Error: Serial port is not connected.\n");
  }
});

// Send network credentials to the ESP32-C6
sendNetworkBtn.addEventListener('click', async () => {
  let SSID = networkSSID.value;
  let Password = networkPassword.value;

  if (SSID === "") {
    return;
  }

  if (SerialConnectionInstance._WEB_SERIAL_CONNECTED) {
    await SerialConnectionInstance._SendData({
      "IS_NETWORK": true,
      "SSID": SSID,
      "PASSWORD": Password
    });

    appendToLog(`Sent Network SSID to ESP32-C6: ${SSID}\n`);
    appendToLog(`Sent Network Password to ESP32-C6: ${Password}\n`);

    networkSender.hidden = true;
  } else {
    appendToLog("Error: Serial port is not connected.\n");
  }
});

export {
  sendToWS
};
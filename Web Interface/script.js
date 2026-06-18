// @ts-nocheck
import { SerialConnection } from "./serial_con.js";

const GLOBAL_EOL = "\n";

// Initialize your custom Serial Connection class
const SerialConnectionInstance = new SerialConnection();

// DOM Elements
const connectBtn = document.getElementById('connectBtn');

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

// Override the UseData method of the class to handle incoming ESP32 data natively
SerialConnectionInstance.UseData = function(decoded_value) {
  appendToLog(decoded_value + GLOBAL_EOL);
  console.log(decoded_value);

  // If your MicroPython script sends specific JSON strings, you can parse them safely here
  try {
    const data = JSON.parse(decoded_value);
    // Example: If ESP32 requests auth, you can auto-trigger UI changes
    if (data.REQUEST_AUTH) {
      showPasswordField();
    }
  } catch (e) {
    // If it's just raw text logs from MicroPython, let it fall through safely
  }
};

// Connect to the ESP32-C6 using the class instance
connectBtn.addEventListener('click', async () => {
  // Use the built-in connection handler from your class
  await SerialConnectionInstance._CreateSerialConnection();

  // If successfully connected, send the initial IP handshake request
  if (SerialConnectionInstance._WEB_SERIAL_CONNECTED) {
    await SerialConnectionInstance.SendData({ "IP_GET": true });

    appendToLog(`Asked ESP32 for it\'s IP\n`);
    
    // Optional: Temporary fallback UI trigger just in case the backend doesn't prompt you
    showPasswordField(); 
  }
});

// Send authentication password to the ESP32-C6
sendPasswordBtn.addEventListener('click', async () => {
  let password = espPassword.value;

  if (password === "") {
    return;
  }

  if (SerialConnectionInstance._WEB_SERIAL_CONNECTED) {
    await SerialConnectionInstance.SendData({ "AUTH_PASSWORD": password });

    appendToLog(`Sent Password to ESP32-C6: ${password}\n`);

    passwordSender.hidden = true;
    showNetworkField();
  } else {
    appendToLog("Error: Serial port is not connected.\n");
  }
});

// Send network credentials to the ESP32-C6
sendNetworkBtn.addEventListener('click', async () => {
  let SSID = networkSSID.value;
  let Password = networkPassword.value;

  if (SSID === "" || Password === "") {
    return;
  }

  if (SerialConnectionInstance._WEB_SERIAL_CONNECTED) {
    await SerialConnectionInstance.SendData({ 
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

// Allow user to send a password to the ESP32-C6
function showPasswordField() {
  passwordSender.hidden = false;
}

// Allow user to send network credentials to the ESP32-C6
function showNetworkField() {
  networkSender.hidden = false;
}
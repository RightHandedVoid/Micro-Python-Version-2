// @ts-nocheck
const GLOBAL_EOL = "\n";
let WebSocketInstance = null;

const websocketConnect = document.getElementById('websocketConnect');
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

websocketConnect.addEventListener('click', async () => {
  WebSocketInstance = new WebSocket(`ws://${window.location.host}/`);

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

export {
  sendToWS
};
from lib.microWebSrv import MicroWebSrv
from robot import Robot


class WS_Handler:
    def __init__(self, terminate_function):
        # Instantiate and bind the server
        self.SRV = MicroWebSrv(webPath='www/', port=8080)
        self.SRV.MaxWebSocketRecvLen = 1024       # Define maximum buffer size
        self.SRV.WebSocketThreaded   = True       # Enable non-blocking threaded execution
        self.SRV.AcceptWebSocketCallback = self._acceptWebSocketCallback

        self._terminate_function = terminate_function
        self._robot = None

        # Start the server
        self.SRV.Start(threaded=True)

    def _acceptWebSocketCallback(self, webSocket, httpClient):
        self._robot = Robot()
        webSocket.RecvTextMessageCallback   = self._recvTextMessageCallback
        webSocket.ClosedCallback            = self._closedCallback

    def _recvTextMessageCallback(self, webSocket, msg):
        self._robot._handleWSMessage(msg)
        webSocket.SendTextMessage("Echo: %s" % msg)

    def _closedCallback(self, webSocket):
        self.SRV.Stop()
        self._terminate_function()

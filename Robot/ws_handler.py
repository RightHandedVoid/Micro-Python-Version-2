from lib.microWebSrv import MicroWebSrv
from robot import Robot
import json


class WS_Handler:
    def __init__(self, terminate_function, robot: Robot):
        # Instantiate and bind the server
        self.SRV = MicroWebSrv(webPath='Web Interface/', port=80)
        self.SRV.MaxWebSocketRecvLen = 1024       # Define maximum buffer size
        self.SRV.WebSocketThreaded   = True       # Enable non-blocking threaded execution
        self.SRV.AcceptWebSocketCallback = self._acceptWebSocketCallback

        self._terminate_function = terminate_function
        self._robot = robot

        # Start the server
        self.SRV.Start(threaded=True)

    def _acceptWebSocketCallback(self, webSocket, httpClient) :
        print("WS ACCEPT")
        webSocket.RecvTextCallback   = self._recvTextCallback
        webSocket.RecvBinaryCallback = self._recvBinaryCallback
        webSocket.ClosedCallback     = self._closedCallback

    def _recvTextCallback(self, webSocket, msg) :
        print("WS RECV TEXT : %s" % msg)
        webSocket.SendText("Reply for %s" % msg)

        self._robot._handleWSMessage(json.loads(msg))

    def _recvBinaryCallback(self, webSocket, data) :
        print("WS RECV DATA : %s" % data)

    def _closedCallback(self, webSocket) :
        print("WS CLOSED")

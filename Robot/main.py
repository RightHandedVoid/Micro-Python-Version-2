from wifi import WiFi
from ws_handler import WS_Handler
from robot import Robot

import sys
import time
import gc


class Main:
    def __init__(self):
        self._wifi = WiFi()
        self._ws_handler = None
        self._ws_started = False
        self._running = True
        self._robot = Robot()
        self._main()

    def _shutdown(self):
        self._running = False

    def _start_ws_server(self):
        SSID = self._wifi._get_ssid()
        try:
            self._ws_handler = WS_Handler(self._shutdown, self._robot)
            self._ws_started = True
            sys.stdout.write(f"WebSocket server started at {SSID}\n")
        except Exception as e:
            sys.stdout.write(f"Failed to start WebSocket server: {e}\n")

    def _main(self):
        gc.collect()

        while self._running:
            if self._ws_started:
                self._robot.watchdog_tick()
                self._robot.led_tick()
                time.sleep_ms(5)
                continue

            if not self._ws_handler:
                self._start_ws_server()

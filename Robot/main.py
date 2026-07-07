from settings import Settings
from serialcon import SerialCon
from wifi import WiFi
from ws_handler import WS_Handler

import sys
import time


class Main:
    def __init__(self):
        self._settings = Settings()
        self._serialcon = SerialCon(self._settings)
        self._wifi = WiFi()
        self._ws_handler = None
        self._ws_started = False
        self._running = True
        self._main()

    def _shutdown(self):
        self._running = False

    def _connect_to_network(self, saved_networks):
        for network in saved_networks:
            try:
                connected, ipaddr = self._wifi._connect_wifi(network['SSID'], network['PASSWORD'])
                if connected:
                    return network['SSID'], ipaddr
            except Exception as e:
                print(f"Failed to connect to {network.get('SSID', '?')}: {e}")
        return None, None

    def _start_ws_server(self, ipaddr, SSID):
        try:
            self._ws_handler = WS_Handler(self._shutdown, ipaddr)
            self._ws_started = True
            sys.stdout.write(f"WebSocket server started on port 8080 at {SSID}\n")
        except Exception as e:
            sys.stdout.write(f"Failed to start WebSocket server: {e}\n")

    def _main(self):
        saved_networks = self._settings.get_WiFi_Networks()
        needs_network = saved_networks is None
        need_to_send_ip = True

        while self._running:
            if self._ws_started:
                time.sleep(1)
                continue

            if needs_network:
                # No saved credentials — collect them interactively over serial
                self._serialcon._main()
                saved_networks = self._settings.get_WiFi_Networks()
                needs_network = saved_networks is None
                need_to_send_ip = True
                continue

            SSID, ipaddr = self._connect_to_network(saved_networks)

            if ipaddr is None:
                sys.stdout.write("Could not connect to any saved network; re-entering setup.\n")
                needs_network = True
                continue

            if need_to_send_ip:
                result = self._serialcon._send_ip_over_serial(ipaddr)
                if result is False:
                    # Serial device reported no network; re-enter setup
                    needs_network = True
                    continue
                # True (IP sent to serial) and None (serial timeout/absent) both allow proceeding
                need_to_send_ip = False

            if not self._ws_handler:
                self._start_ws_server(ipaddr, SSID)

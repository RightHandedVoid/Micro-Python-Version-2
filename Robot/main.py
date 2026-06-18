from settings import Settings
from serialcon import SerialCon
from wifi import WiFi
from ws_handler import WS_Handler

import sys
import select


class Main:
    def __init__(self):
        self._settings = Settings()
        self._serialcon = SerialCon(self._settings)
        self._wifi = WiFi()

        self._ws_handler = None
        self._has_sent_ip = False
        self._need_to_send_ip = True
        self._needs_network = False
        self._running = True

        self._main()

    def _commit_suicide(self):
        self._running = False

    def _connect_to_network(self, saved_networks) -> str | bool:
        for network in saved_networks:
            try:
                res, ipaddr = self._wifi.__connect_wifi(network['SSID'], network['PASSWORD'])

                if res:
                    return ipaddr

            except Exception as e:
                pass
        
        return False

    def _main(self):
        saved_networks = self._settings.get_WiFi_Networks()

        while self._running:
            # If no WiFi networks saved
            if not saved_networks or self._needs_network:
                self._serialcon._main()
                saved_networks = self._settings.get_WiFi_Networks()

                self._needs_network = False
                self._has_sent_ip = False

            # If WiFi networks have been saved
            else:
                ipaddr = self._connect_to_network(saved_networks)
                res = False

                if self._need_to_send_ip:
                    res = self._serialcon._send_ip_over_serial(ipaddr)

                if res is True:
                    self._has_sent_ip = True

                elif res is False:
                    self._needs_network = True

                if not self._needs_network and res is None:
                    self._need_to_send_ip = False
                    
                    if not self._ws_handler:
                        self._ws_handler = WS_Handler(self._commit_suicide)

                        sys.stdout.write(f"Web Socket Server started on Port 8080\n")

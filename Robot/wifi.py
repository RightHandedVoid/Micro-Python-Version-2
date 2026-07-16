import network
import random


class WiFi:
    def __init__(self):
        self.essid = f"BattleBot{random.randint(1000, 9999)}"

        ap = network.WLAN(network.AP_IF)
        ap.active(True)                       # activate first
        ap.config(
            essid=self.essid,
            key='battlebot',       # 8+ chars for WPA2, or authmode=AUTH_OPEN
            channel=6
        )
    
    def _get_ssid(self):
        return self.essid

import network


class WiFi:
    def __init__(self):
        self.essid = "BattleBot"

        ap = network.WLAN(network.AP_IF)
        ap.active(True)                       # activate first
        ap.config(
            essid=self.essid,
            password='battlebot',       # 8+ chars for WPA2, or authmode=AUTH_OPEN
            channel=6
        )
    
    def _get_ssid(self):
        return self.essid

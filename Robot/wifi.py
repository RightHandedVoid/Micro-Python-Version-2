import network
import time


class WiFi:
    def __init__(self):
        self._wlan = network.WLAN(network.STA_IF)
    
    def __connect_wifi(self, ssid, password) -> tuple[bool, str | None]:
        self._wlan.active(True)
        
        if not self._wlan.isconnected():
            self._wlan.connect(ssid, password)
            
            timeout = 10
            while not self._wlan.isconnected() and timeout > 0:
                time.sleep(1)
                timeout -= 1
        
        if self._wlan.isconnected():
            return True, self._wlan.ifconfig()
            
        else:
            return False, None

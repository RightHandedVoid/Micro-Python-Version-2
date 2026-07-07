import network
import time
import gc


class WiFi:
    def __init__(self):
        self._wlan = network.WLAN(network.STA_IF) 

        if self._wlan.active():
            self._wlan.active(False)
            time.sleep(0.5)

        gc.collect()

        self._wlan.active(True)
        self._wlan.config(pm=network.WLAN.PM_NONE)
    
    def _connect_wifi(self, ssid, password) -> tuple[bool, str | None]:
        self._wlan.active(False)
        time.sleep(0.5)
        self._wlan.active(True)

        if not self._wlan.isconnected():
            if password == "":
                self._wlan.connect(ssid)
            
            else:
                self._wlan.connect(ssid, password)
            
            timeout = 10
            while not self._wlan.isconnected() and timeout > 0:
                time.sleep(1)
                timeout -= 1
        
        if self._wlan.isconnected():
            return True, self._wlan.ifconfig()
            
        else:
            return False, None

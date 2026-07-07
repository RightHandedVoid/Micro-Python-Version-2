import select
import sys
import json
import time  # Imported for tracking the timeout


class SerialCon:
    def __init__(self, settings):
        # Preset Variables
        self._settings = settings
        self.poll_obj = select.poll()

        self.poll_obj.register(sys.stdin, 1)
        self.__setting_up = True

    def _send_ip_over_serial(self, ip_addr, timeout_seconds=10) -> None | bool:
        """
        Polls for serial input and returns after processing a message 
        or when the specified timeout_seconds has elapsed.
        """
        start_time = time.time()

        while True:
            # 1. Check if the overall timeout has been exceeded
            if time.time() - start_time > timeout_seconds:
                sys.stdout.write("Timeout reached waiting for IP_GET request.\n")
                print(ip_addr[0])
                break

            # 2. Poll for data with a 100ms timeout
            if self.poll_obj.poll(100):
                complete_msg = sys.stdin.readline()

                if complete_msg:
                    try:
                        msg_data = json.loads(complete_msg)
                    except json.JSONDecodeError:
                        # Defensive check in case of malformed serial data
                        continue
                    
                    msg_data_ip_get = msg_data.get("IP_GET")
                    if msg_data_ip_get and not ip_addr:
                        sys.stdout.write(f"Unable to connect to any saved networks!\n")
                        return False
                    
                    elif msg_data_ip_get and ip_addr:
                        obj = {"IP_ADDR": ip_addr[0]}
                        sys.stdout.write(f"{json.dumps(obj)}\n")
                        return True
    
    def _main(self):
        sys.stdout.write("Running SerialCon _Main")

        while self.__setting_up:
            complete_msg = None
            while True:

                # Check if data is available from USB
                if self.poll_obj.poll(100):  # 100ms timeout
                    # Read the incoming data from the PC
                    complete_msg = sys.stdin.readline()

                    if complete_msg:
                        break
            
            msg_data = json.loads(complete_msg)
            msg_data_auth = msg_data.get("AUTH_PASSWORD")
            msg_data_network = msg_data.get("IS_NETWORK")

            if msg_data_auth:
                self._settings.set_authorized_token(msg_data_auth)

                sys.stdout.write(f"Received Auth Password!\n")

            elif msg_data_network:
                ssid = msg_data.get("SSID")
                password = msg_data.get("PASSWORD")

                self._settings.set_WiFi_Credentials(ssid, password)
                sys.stdout.write(f"Received WiFi Credentials!\n")
                break
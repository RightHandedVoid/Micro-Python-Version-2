import json
import os


class Settings:
    def __init__(self):
        # Preset private variables
        self.__settings_file = "settings.json"

        # Preset protected variables
        self._default_settings = {
            "Wi-Fi_Credentials": [],
            "Authorized_Tokens": []
        }
        
        # Public to class variables
        self.settings_data = None

        # Startup functions
        self._check_for_settings_file()
        self._publicise_settings()

    @staticmethod
    def __file_exists(filename):
        try:
            os.stat(filename)
            return True
        except OSError:
            return False

    def _publicise_settings(self):
        # Removed encoding="utf-8" for strict MicroPython port compatibility
        with open(self.__settings_file, "r") as file:
            self.settings_data = json.load(file)

    def _publish_settings(self):
        with open(self.__settings_file, "w") as file:
            # Removed ensure_ascii and indent arguments
            json.dump(self.settings_data, file)
        
        self._publicise_settings()

    def validate_settings_file(self):
        pass

    def _check_for_settings_file(self):
        if not self.__file_exists(self.__settings_file):
            with open(self.__settings_file, "w") as file:
                # Removed ensure_ascii and indent arguments
                json.dump(self._default_settings, file)

    def set_WiFi_Credentials(self, SSID, PASSWORD):
        networks = self.settings_data["Wi-Fi_Credentials"]

        # Streamlined loop that properly updates existing networks OR appends new ones
        found = False
        for network in networks:
            if network.get("SSID") == SSID:
                network["PASSWORD"] = PASSWORD
                found = True
                break

        if not found:
            networks.append({
                "SSID": SSID,
                "PASSWORD": PASSWORD
            })
        
        self._publish_settings()

    def get_WiFi_Networks(self) -> list[dict[str, str]] | None:
        WiFi_Networks = self.settings_data["Wi-Fi_Credentials"]

        if len(WiFi_Networks) > 0:
            return WiFi_Networks
        else:
            return None

    def set_authorized_token(self, TOKEN):
        authorized_tokens = self.settings_data["Authorized_Tokens"]

        found = False
        for auth_token in authorized_tokens:
            if auth_token == TOKEN:
                found = True
                break
        
        if not found:
            authorized_tokens.append(TOKEN)
        
        self._publish_settings()
    
    def get_authorized_tokens(self) -> list[str] | None:
        authorized_tokens = self.settings_data["Authorized_Tokens"]

        if len(authorized_tokens) > 0:
            return authorized_tokens
        else:
            return None
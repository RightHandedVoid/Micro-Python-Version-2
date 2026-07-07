from machine import Pin


class Robot:
    def __init__(self):
        pass

    def _handleWSMessage(self, ws_msg):
        if "Joystick_1" in ws_msg:
            pass

        elif "Joystick_2" in ws_msg:
            pass
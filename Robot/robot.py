from machine import PWM, Pin, ADC
import time
import json
import math


TIMEOUT_MS = 10000
PWM_FREQUENCY = 1000
BLINK_MS = 500


class Robot:
    def __init__(self):
        self._last_msg = None
        self._telem_ctr = 0

        self._teleop = False
        self._last_blink = time.ticks_ms()

        self.led = Pin(2, Pin.OUT)
        self.vsense = ADC(Pin(1))
        self.motor1 = PWM(23, freq=PWM_FREQUENCY, duty_u16=0), PWM(16, freq=PWM_FREQUENCY, duty_u16=0)
        self.motor2 = PWM(21, freq=PWM_FREQUENCY, duty_u16=0), PWM(22, freq=PWM_FREQUENCY, duty_u16=0)
        self.mechanism = Pin(0, Pin.OUT)

        self.vense_sample_size = 10
        self.led.value(1)

    def mark_alive(self):
        self._last_msg = time.ticks_ms()

    def led_tick(self):
        if not self._teleop:
            self.led.value(1)                        # solid = ready
            return
        if time.ticks_diff(time.ticks_ms(), self._last_blink) >= BLINK_MS:
            self._last_blink = time.ticks_ms()
            self.led.value(0 if self.led.value() else 1)

    def get_state_of_charge(self):
        arr = []

        for i in range(self.vense_sample_size):
            raw_value = self.vsense.read_uv()
            final_value = ((raw_value / 1e+6) * (8.014 - 0.04007)) / 3.3

            arr.append(final_value)

        # max = 8.5v    min = 5.5v      (extrapolated from (series) nominal voltage of 7.4, maximum charge voltage of 8.4 (rounded up to 8.5), and cut-off voltage of 5.5v)
        current_soc = sum(arr) / len(arr)
        volts = float(math.floor(current_soc * 10) / 10)

        if volts >= 8.2:
            return 1.0, volts
        
        elif volts < 8.2 and volts >= 8.0:
            return 0.9, volts
        
        elif volts < 8.0 and volts >= 7.7:
            return 0.8, volts
        
        elif volts < 7.7 and volts >= 7.4:
            return 0.6, volts
        
        elif volts < 7.4 and volts >= 7.2:
            return 0.4, volts
        
        elif volts < 7.2 and volts >= 7.0:
            return 0.25, volts
        
        elif volts < 7.0 and volts >= 6.8:
            return 0.1, volts
        
        elif volts < 6.8 and volts >= 5.5:
            return 0.05, volts
        
        else:
            return 0, volts

    def watchdog_tick(self):
        if self._last_msg is None:
            return
        if time.ticks_diff(time.ticks_ms(), self._last_msg) > TIMEOUT_MS:
            self._all_stop()

    def _all_stop(self):
        self.motor1[0].duty_u16(0)
        self.motor1[1].duty_u16(0)
        self.motor2[0].duty_u16(0)
        self.motor2[1].duty_u16(0)

    def _calculate_duty(self, value):
        angle = max(0, min(100, abs(int(value))))  # Clamp

        # Convert angle (0-180) to duty cycle (2.5%-12.5% of 65535)
        min_duty = 0  # ~2.5% of 65535
        max_duty = 65535   # ~12.5% of 65535

        # abs(angle) accounts for joystick providing a range of -100 to 100
        # dividing by 100 is just the maximum value of the slider equivalent
        return int(min_duty + (angle / 100) * (max_duty - min_duty))

    def Drive(self, ws_msg: dict[str: bool | dict[str: int]]):
        c_ws_msg = ws_msg.copy()

        if c_ws_msg:
            if c_ws_msg["Teleoperation"] == False:
                return

            c_ws_msg.pop("Teleoperation", None)
            c_ws_msg.pop("Autonomous", None)
            c_ws_msg.pop("Mechanism", None)

        joystick1_duty = self._calculate_duty(c_ws_msg["Joystick_1"]["Y"])
        joystick2_duty = self._calculate_duty(c_ws_msg["Joystick_2"]["Y"])

        for k, v in c_ws_msg.items():
            joystick_val = v["Y"]
            motor = None
            duty = None

            if k == "Joystick_1":
                motor = self.motor1
                duty = joystick1_duty

            elif k == "Joystick_2":
                motor = self.motor2
                duty = joystick2_duty

            if joystick_val < 0:
                motor[0].duty_u16(duty)
                motor[1].duty_u16(0)

            elif joystick_val > 0:
                motor[0].duty_u16(0)
                motor[1].duty_u16(duty)

            else:
                motor[0].duty_u16(0)
                motor[1].duty_u16(0)

    def _handleWSMessage(self, websocket, ws_msg: dict):
        self._telem_ctr = (self._telem_ctr + 1) % 20

        if self._telem_ctr == 0:
            soc, volts = self.get_state_of_charge()

            websocket.SendText(json.dumps({
                "t": "telem", 
                "soc": soc,
                "v": volts
            }))

        self.Drive(ws_msg)

        self.mechanism.value(1) if ws_msg["Mechanism"] == True else self.mechanism.value(0)

        self._teleop = ws_msg["Teleoperation"]

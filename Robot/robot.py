from machine import PWM


class Robot:
    def __init__(self):
        self.motor1 = PWM(23, freq=50, duty_u16=0), PWM(16, freq=50, duty_u16=0)
        self.motor2 = PWM(21, freq=50, duty_u16=0), PWM(22, freq=50, duty_u16=0)

        self.deadzone = 10

    def _calculate_duty(self, value):
        angle = max(0, min(180, abs(int(value))))  # Clamp

        # Convert angle (0-180) to duty cycle (2.5%-12.5% of 65535)
        min_duty = 0  # ~2.5% of 65535
        max_duty = 65535   # ~12.5% of 65535

        # abs(angle) accounts for joystick providing a range of -100 to 100
        # dividing by 100 is just the maximum value of the slider equivalent
        return int(min_duty + (angle / 100) * (max_duty - min_duty))

    def Drive(self, motor_val):
        active_joystick = "Joystick_1" if "Joystick_1" in motor_val else "Joystick_2"
        joystick_val = motor_val[active_joystick]["Y"]

        print(f"{active_joystick} - ${joystick_val}")

        duty = self._calculate_duty(joystick_val)

        print(f"duty cycle - {duty}")

        if active_joystick == "Joystick_1":

            if joystick_val <= -self.deadzone:
                self.motor1[0].duty_u16(duty)
                self.motor1[1].duty_u16(0)

            elif joystick_val >= self.deadzone:
                self.motor1[0].duty_u16(0)
                self.motor1[1].duty_u16(duty)

            else:
                self.motor1[0].duty_u16(0)
                self.motor1[1].duty_u16(0)

        elif active_joystick == "Joystick_2":
            if joystick_val <= -self.deadzone:
                self.motor2[0].duty_u16(duty)
                self.motor2[1].duty_u16(0)

            elif joystick_val >= self.deadzone:
                self.motor2[0].duty_u16(0)
                self.motor2[1].duty_u16(duty)

            else:
                self.motor2[0].duty_u16(0)
                self.motor2[1].duty_u16(0)

    def _handleWSMessage(self, ws_msg):
        self.Drive(ws_msg)
# RoboWhisker V2 Robot Code/User Interface

This repository is the homebase for the code written for an internship held by Whisker Technologies during June-July of 2026.

This repo is split into two halves, **Robot** and **Web Interface**. Simply, **Robot** is the subfolder where all of the robot code lives, while **Web Interface** is similar, except instead of robot code it holds the main "control interface" that is intended to be used to pilot the robot.

## Explaination

### "Robot" Subfolder

This subfolder contains the following files/folders:
* lib/
* boot.py
* main.py
* robot.py
* wifi.py
* ws_handler.py

The `lib/` folder contains `microWebSrv.py` and `microWebSocket.py`, these files are crucial for piloting the robot, as they provide a WebSocket server which is used for communication between the UI and the robot's code. Those two files were obtained from [jczic's MicroWebSrv](https://github.com/jczic/MicroWebSrv/tree/master)

The `boot.py` file is a simple micropython file that imports then initializes the Main class from `main.py`.

The `main.py` file contains a Main class, and `__init__` initializes the WiFi and Robot classes. The `Main` class also creates a `_shutdown`and `_start_ws_server` for shutting down the main loop and starting the WebSocket server before starting the main loop.

The `wifi.py` file contains code for starting up the robot's AP and presenting itself as a WiFi network. It also contains a getter for obtaining the SSID.

The `ws_handler.py` file is dedicated to integrating MicroWebSrv into the robot's code. The file contains functions that activate on the WebSocket callback, onMessage, onClosed, etc.

The `robot.py` file is dedicated to controlling the micro controller which powers the whole robot. Functions exist for getting SoC, stopping all of the motors, driving all the motors, etc.

### Web Interface Subfolder

This subfolder contains the following files/folders:
* index.html
* styles.css
* script.js
* joysticks.js
* control_state.js

The `index.html` file is the main UI, it contains all of the page elements that power the user interface.

The `styles.css` file is what turns `index.html` from a crude interface into something sleek and presentable. It does all that while also making the UI accessable on mobile devices.

The `script.js` file is the main logic file, it handles most of the controls on the UI as well as the WebSocket connection by being the only file allowed to send the "global" Control State object through the WebSocket, and also accepting objects that are sent from the robot. What it doesn't do is handle any of the joysticks/sliders.

The `joysticks.js` file is dedicated to handling joystick/slider inputs. However, instead of sending anything through the WebSocket, this file manipulates a "global" Control State, where `script.js` handles sending it through the WebSocket.

The `control_state.js` file is purely dedicated to creating the "global" Control State object and exporting it out to the other files that need it.

## How to deploy

The robot code is based off of an XAIO ESP32 C6 using MicroPython, so you deploy it similarly. 

**XIAO ESP32 C6 PINOUT**
![](https://forum.seeedstudio.com/uploads/default/original/3X/e/6/e65acc8901676bc382061370a20af4e52b4aff1d.jpeg)

Assuming your board is already soldered onto a premade PCB, these should be the respective physical pins for whichever mechanism or sensor connection. 

If they are not, you may change them in `robot.py`, you will have to reference the respective GPIO pin for the physical Pin inside the `Pin` or `ADC` classes.

* Mechanism 1 - D0
* VSENSE - D1
* RSL - D2
* Motor 1 - D5 & D6
* Motor 2 - D3 & D4

To deploy code onto the micro controller, and to also flash the micro controller with MicroPython, it is advised to install and use [Thonny](https://thonny.org/).

Once the micro controller has been flashed with Micropython, upload the following files:

* `boot.py`
* `main.py`
* `robot.py`
* `wifi.py`
* `ws_handler.py`
* `/lib/`
* `/Web Interface/` **MUST BE NAMED "*Web Interface*" EXACTLY**

With those uploaded, you may press the "Stop/Restart Backend" button to refresh the micro controller. Should it reload with no issues, you may disconnect the micro controller from USB.

When you reload the code, one of the connected motors may start spinning, but it should stop after some seconds. 

Once it does stop, you should open WiFi settings on your mobile phone, or on your computer if it supports touchscreen. You should see `BattleBotXXXX` where the Xs are random numbers. 

This resets when the robot is turned off and on, but you can connect to it without a password. Once you're connected, go to your web browser and type in `192.168.4.1`. You should see the control panel.

To pilot the robot, press the `Connect` button, then press the `Teleop` button. You should now be able to move either slider to move that side's motor. You can also press the large `M` button to toggle the mechanism.
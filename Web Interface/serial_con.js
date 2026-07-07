// @ts-nocheck
const GLOBAL_EOL = "\n";
const Control_STX = 0x02;
const Control_ETX = 0x03;

function intToBytes(num, byteSize = 4, littleEndian = false) {
    const buffer = new ArrayBuffer(byteSize);
    const view = new DataView(buffer);
    
    // Set the value based on your expected integer size
    if (byteSize === 4) view.setInt32(0, num, littleEndian);
    else if (byteSize === 2) view.setInt16(0, num, littleEndian);
    else if (byteSize === 1) view.setInt8(0, num, littleEndian);
    
    // Convert the buffer into a readable array of bytes
    return new Uint8Array(buffer);
}

class SerialConnection {
    #SerialReference = null;
    #WebSerialPort = null;
    #WebSerialReader = null;
    #ReadableStreamClosed = null;
    #KeepReading = false;

    #IsConnected = false;

    #PacketSeqNum = 0;
    #PacketRcvRes = false;

    constructor() {
        // Predefined Variables
        this._BAUD_RATE = 115200;

        // Overwriteable Variables
        this._WEB_SERIAL_POSSIBLE = true;
        this._WEB_SERIAL_CONNECTED = false;
    };

    IsConnected() {
        return this.#IsConnected;
    };

    async _CreateSerialConnection() {
        // If Web Serial is not enabled then early-return
        if (!this._WEB_SERIAL_POSSIBLE || this._WEB_SERIAL_CONNECTED) {
            return;
        };

        // Check if Web Serial is available in browser
        if ('serial' in navigator) {
            try {
                // Request user to select the ESP32-C6 COM port
                this.#WebSerialPort = await navigator.serial.requestPort();
                this.#SerialReference = navigator.serial;

                await this.#WebSerialPort.open({ baudRate: this._BAUD_RATE });

                this._WEB_SERIAL_CONNECTED = true;
                this.#KeepReading = true;
                this.#IsConnected = true;

                // Start the read loop without blocking the main execution thread
                this._ReadLoop();
            } catch (err) {
                console.log(`Error: ${err.message}\n`);
            }
        } else {
            alert("WebSerial API not supported in this browser. Use Chrome or Edge.\n");
            this._WEB_SERIAL_POSSIBLE = false;
        };
    };

    async _DisconnectSerialConnection() {
        this.#KeepReading = false;
        this.#IsConnected = false;
        this._WEB_SERIAL_CONNECTED = false;

        // Cancel the reader — this propagates through the TextDecoderStream
        // back to port.readable, which unblocks the pipeTo pipe.
        // Do NOT call releaseLock() here; _ReadLoop's finally block owns that.
        if (this.#WebSerialReader) {
            try {
                await this.#WebSerialReader.cancel();
            } catch (err) {
                console.log(`Reader cancel notice: ${err.message}`);
            }
        }

        // Capture the promise before _ReadLoop's finally can null it out,
        // then wait for the pipe to fully settle so port.readable is unlocked.
        const pipePromise = this.#ReadableStreamClosed;
        if (pipePromise) {
            await pipePromise.catch(() => {});
        }

        if (this.#WebSerialPort) {
            try {
                await this.#WebSerialPort.close();
                console.log("Port closed successfully");
            } catch (err) {
                console.error(`Error while closing port: ${err.message}`);
            }
            this.#WebSerialPort = null;
        }
    };

    __CreatePacket(json_data) {
        let packet = Control_STX + intToBytes(this.#PacketSeqNum, 1);


    };

    async _SendData(json_data) {
        if (this.#WebSerialPort && this.#WebSerialPort.writable) {
            const encoder = new TextEncoder();
            const writer = this.#WebSerialPort.writable.getWriter();

            try {
                // Matches the expected data in your MicroPython script
                await writer.write(
                    encoder.encode(
                        JSON.stringify(json_data) + GLOBAL_EOL
                    )
                );
            } catch (err) {
                console.error(`Error sending data: ${err.message}`);
            } finally {
                writer.releaseLock();
            }
        }
    };

    _UseData(data) {
        // Data is now guaranteed to be a single full line string stripped of its \n
        console.log(data);
    };

    async _ReadLoop() {
        if (!this.#WebSerialPort || !this.#WebSerialPort.readable) return;

        const textDecoderStream = new TextDecoderStream();
        // Store the pipe promise so _DisconnectSerialConnection can await it.
        // This MUST be caught somewhere — an unhandled rejection is what surfaces
        // as "The device has been lost" in the DevTools console.
        this.#ReadableStreamClosed = this.#WebSerialPort.readable.pipeTo(textDecoderStream.writable);
        this.#WebSerialReader = textDecoderStream.readable.getReader();
        let buffer = "";

        try {
            while (this.#KeepReading) {
                const { value, done } = await this.#WebSerialReader.read();
                if (done) break;

                if (value) {
                    buffer += value;
                    const lines = buffer.split(GLOBAL_EOL);
                    buffer = lines.pop();
                    for (const line of lines) {
                        if (line.trim() !== "") {
                            this._UseData(line);
                        }
                    }
                }
            }
        } catch (err) {
            console.log(`\n[Read Error Caught]: ${err}\n`);
            console.log(`\n[Read Error Caught]: ${err.message}\n`);
        } finally {
            if (this.#WebSerialReader) {
                try {
                    this.#WebSerialReader.releaseLock();
                } catch (e) {}
                this.#WebSerialReader = null;
            }
            // Await and suppress the pipe promise here so it is never unhandled.
            // port.readable stays locked until this settles, so we must await it
            // before _DisconnectSerialConnection can safely call port.close().
            await this.#ReadableStreamClosed.catch(() => {});
            this.#ReadableStreamClosed = null;
        }
    };
};

export {
    SerialConnection
};
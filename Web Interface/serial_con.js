// @ts-nocheck
const GLOBAL_EOL = "\n";

class SerialConnection {
    #SerialReference = null;
    #WebSerialPort = null;
    #KeepReading = true; // Flag to gracefully stop the read loop if needed

    constructor() {
        // Predefined Variables
        this._BAUD_RATE = 115200;

        // Overwriteable Variables
        this._WEB_SERIAL_POSSIBLE = true;
        this._WEB_SERIAL_CONNECTED = false;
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

    async SendData(json_data) {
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

    UseData(data) {
        // Data is now guaranteed to be a single full line string stripped of its \n
        console.log(data);
    };

    // Continuously read and reconstruct streamed chunks into full lines
    async _ReadLoop() {
        while (this.#WebSerialPort && this.#WebSerialPort.readable && this.#KeepReading) {
            let reader;
            try {
                // We use standard streams to handle decoding and splitting lines natively
                const textDecoderStream = new TextDecoderStream();
                const readableStreamClosed = this.#WebSerialPort.readable.pipeTo(textDecoderStream.writable);

                // Read from the decoded text stream
                reader = textDecoderStream.readable.getReader();
                let buffer = "";

                while (this.#KeepReading) {
                    const { value, done } = await reader.read();
                    if (done) break;

                    if (value) {
                        buffer += value;
                        // Split the buffer by your end-of-line character
                        const lines = buffer.split(GLOBAL_EOL);

                        // Keep the last, potentially incomplete segment in the buffer
                        buffer = lines.pop();

                        // Process every fully received line
                        for (const line of lines) {
                            if (line.trim() !== "") {
                                this.UseData(line);
                            }
                        }
                    }
                }
            } catch (err) {
                console.log(`\n[Read Error Caught]: ${err.message}\n`);
            } finally {
                if (reader) {
                    try {
                        reader.releaseLock();
                    } catch (e) {
                        // Handle cases where the stream is already closed/errored
                    }
                }
            }

            // Brief pause before trying to re-establish the stream if dropped unexpectedly
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    };
};

export {
    SerialConnection
};
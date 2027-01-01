/**
 * Brotli Compress operation.
 *
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import OperationError from "../errors/OperationError.mjs";
import { isWorkerEnvironment } from "../Utils.mjs";
import { compress } from "brotli";

/**
 * Copy a byte view into its own ArrayBuffer.
 *
 * @param {Uint8Array} bytes
 * @returns {ArrayBuffer}
 */
function copyBuffer(bytes) {
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

/**
 * Brotli Compress operation
 */
class BrotliCompress extends Operation {

    /**
     * BrotliCompress constructor
     */
    constructor() {
        super();

        this.name = "Brotli Compress";
        this.module = "Brotli";
        this.description = "Compresses data with Brotli, the stream used for HTTP content-encoding br.";
        this.infoURL = "https://wikipedia.org/wiki/Brotli";
        this.inputType = "ArrayBuffer";
        this.outputType = "ArrayBuffer";
        this.args = [
            {
                name: "Quality",
                type: "number",
                value: 5,
                min: 0,
                max: 11
            }
        ];
    }

    /**
     * @param {ArrayBuffer} input
     * @param {Object[]} args
     * @returns {ArrayBuffer}
     */
    async run(input, args) {
        const [quality] = args;
        // The compressor emits nothing for an empty buffer. 0x3b is the
        // standard empty Brotli stream, and the same library can decompress it.
        if (input.byteLength === 0) {
            return new Uint8Array([0x3b]).buffer;
        }
        if (isWorkerEnvironment()) self.sendStatusMessage("Compressing data...");
        try {
            const compressed = await compress(new Uint8Array(input), { quality });
            if (!compressed) {
                throw new OperationError("Could not compress the data with Brotli.");
            }
            return copyBuffer(compressed);
        } catch (err) {
            if (err?.type === "OperationError") throw err;
            throw new OperationError("Could not compress the data with Brotli.");
        } finally {
            if (isWorkerEnvironment()) self.sendStatusMessage("");
        }
    }

}

export default BrotliCompress;

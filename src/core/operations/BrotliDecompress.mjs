/**
 * Brotli Decompress operation.
 *
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import OperationError from "../errors/OperationError.mjs";
import { isWorkerEnvironment } from "../Utils.mjs";
import { decompress } from "brotli";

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
 * Brotli Decompress operation
 */
class BrotliDecompress extends Operation {

    /**
     * BrotliDecompress constructor
     */
    constructor() {
        super();

        this.name = "Brotli Decompress";
        this.module = "Brotli";
        this.description = "Decompresses a raw Brotli stream, including HTTP content-encoding br.";
        this.infoURL = "https://wikipedia.org/wiki/Brotli";
        this.inputType = "ArrayBuffer";
        this.outputType = "ArrayBuffer";
        this.args = [];
    }

    /**
     * @param {ArrayBuffer} input
     * @param {Object[]} args
     * @returns {ArrayBuffer}
     */
    async run(input, args) {
        if (input.byteLength <= 0) {
            throw new OperationError("Please provide an input.");
        }
        if (isWorkerEnvironment()) self.sendStatusMessage("Decompressing data...");
        try {
            const decompressed = decompress(new Uint8Array(input));
            if (!decompressed) {
                throw new OperationError("Data is not valid Brotli.");
            }
            return copyBuffer(decompressed);
        } catch (err) {
            if (err?.type === "OperationError") throw err;
            throw new OperationError("Data is not valid Brotli.");
        } finally {
            if (isWorkerEnvironment()) self.sendStatusMessage("");
        }
    }

}

export default BrotliDecompress;

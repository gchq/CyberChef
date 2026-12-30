/**
 * Zstandard Decompress operation.
 *
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import OperationError from "../errors/OperationError.mjs";
import { isWorkerEnvironment } from "../Utils.mjs";
import { loadZstd, decompress } from "../lib/Zstd.mjs";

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
 * Zstandard Decompress operation
 */
class ZstandardDecompress extends Operation {

    /**
     * ZstandardDecompress constructor
     */
    constructor() {
        super();

        this.name = "Zstandard Decompress";
        this.module = "Zstd";
        this.description = "Decompresses a single Zstandard frame.";
        this.infoURL = "https://wikipedia.org/wiki/Zstd";
        this.inputType = "ArrayBuffer";
        this.outputType = "ArrayBuffer";
        this.args = [];
        this.checks = [
            {
                pattern: "^\\x28\\xb5\\x2f\\xfd",
                flags: "",
                args: []
            }
        ];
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
        if (isWorkerEnvironment()) self.sendStatusMessage("Loading Zstandard...");
        try {
            await loadZstd();
            if (isWorkerEnvironment()) self.sendStatusMessage("Decompressing data...");
            return copyBuffer(decompress(new Uint8Array(input)));
        } catch (err) {
            if (err?.type === "OperationError") throw err;
            throw new OperationError("Data is not valid Zstandard.");
        } finally {
            if (isWorkerEnvironment()) self.sendStatusMessage("");
        }
    }

}

export default ZstandardDecompress;

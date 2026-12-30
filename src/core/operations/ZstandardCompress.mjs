/**
 * Zstandard Compress operation.
 *
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import OperationError from "../errors/OperationError.mjs";
import { isWorkerEnvironment } from "../Utils.mjs";
import { loadZstd, compress } from "../lib/Zstd.mjs";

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
 * Zstandard Compress operation
 */
class ZstandardCompress extends Operation {

    /**
     * ZstandardCompress constructor
     */
    constructor() {
        super();

        this.name = "Zstandard Compress";
        this.module = "Zstd";
        this.description = "Compresses data with Zstandard into a single frame. Zstandard (.zst) is used for Linux packages, logs, and archives.";
        this.infoURL = "https://wikipedia.org/wiki/Zstd";
        this.inputType = "ArrayBuffer";
        this.outputType = "ArrayBuffer";
        this.args = [
            {
                name: "Compression level",
                type: "number",
                value: 3,
                min: 1,
                max: 22
            }
        ];
    }

    /**
     * @param {ArrayBuffer} input
     * @param {Object[]} args
     * @returns {ArrayBuffer}
     */
    async run(input, args) {
        const [level] = args;
        if (isWorkerEnvironment()) self.sendStatusMessage("Loading Zstandard...");
        try {
            await loadZstd();
            if (isWorkerEnvironment()) self.sendStatusMessage("Compressing data...");
            return copyBuffer(compress(new Uint8Array(input), level));
        } catch (err) {
            if (err?.type === "OperationError") throw err;
            throw new OperationError("Could not compress the data with Zstandard.");
        } finally {
            if (isWorkerEnvironment()) self.sendStatusMessage("");
        }
    }

}

export default ZstandardCompress;

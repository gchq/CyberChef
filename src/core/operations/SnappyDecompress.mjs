/**
 * Snappy Decompress operation.
 *
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import OperationError from "../errors/OperationError.mjs";
import SnappyJS from "snappyjs";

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
 * Snappy Decompress operation
 */
class SnappyDecompress extends Operation {

    /**
     * SnappyDecompress constructor
     */
    constructor() {
        super();

        this.name = "Snappy Decompress";
        this.module = "Compression";
        this.description = "Decompresses one raw Snappy block. Framed Snappy streams (.sz) are not accepted.";
        this.infoURL = "https://wikipedia.org/wiki/Snappy_(compression)";
        this.inputType = "ArrayBuffer";
        this.outputType = "ArrayBuffer";
        this.args = [];
    }

    /**
     * @param {ArrayBuffer} input
     * @param {Object[]} args
     * @returns {ArrayBuffer}
     */
    run(input, args) {
        if (input.byteLength <= 0) {
            throw new OperationError("Please provide an input.");
        }
        try {
            return copyBuffer(SnappyJS.uncompress(new Uint8Array(input)));
        } catch (err) {
            throw new OperationError(err.message || "Data is not valid Snappy.");
        }
    }

}

export default SnappyDecompress;

/**
 * Snappy Compress operation.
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
 * Snappy Compress operation
 */
class SnappyCompress extends Operation {

    /**
     * SnappyCompress constructor
     */
    constructor() {
        super();

        this.name = "Snappy Compress";
        this.module = "Compression";
        this.description = "Compresses one raw Snappy block, the form used by LevelDB. This is not the framed Snappy stream format.";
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
        try {
            return copyBuffer(SnappyJS.compress(new Uint8Array(input)));
        } catch (err) {
            throw new OperationError("Could not compress the data with Snappy.");
        }
    }

}

export default SnappyCompress;

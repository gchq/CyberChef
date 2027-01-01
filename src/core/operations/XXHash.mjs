/**
 * xxHash operation.
 *
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import OperationError from "../errors/OperationError.mjs";
import XXH from "xxhashjs";

const VARIANTS = ["XXH32", "XXH64"];

/**
 * xxHash operation
 */
class XXHash extends Operation {

    /**
     * XXHash constructor
     */
    constructor() {
        super();

        this.name = "xxHash";
        this.module = "Hashing";
        this.description = "Calculates an xxHash digest. xxHash is a fast non-cryptographic hash used as a file identifier. The result is lowercase hexadecimal.";
        this.infoURL = "https://wikipedia.org/wiki/XxHash";
        this.inputType = "ArrayBuffer";
        this.outputType = "string";
        this.args = [
            {
                name: "Variant",
                type: "option",
                value: VARIANTS
            },
            {
                name: "Seed",
                type: "number",
                value: 0,
                min: 0,
                max: 4294967295
            }
        ];
    }

    /**
     * @param {ArrayBuffer} input
     * @param {Object[]} args
     * @returns {string}
     */
    run(input, args) {
        const [variant, seed] = args;
        if (!VARIANTS.includes(variant)) {
            throw new OperationError(`Unsupported xxHash variant: ${variant}`);
        }

        const bytes = new Uint8Array(input);
        const view = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
        const digest = variant === "XXH64" ? XXH.h64(view, seed >>> 0) : XXH.h32(view, seed >>> 0);
        const width = variant === "XXH64" ? 16 : 8;
        return digest.toString(16).padStart(width, "0");
    }

}

export default XXHash;

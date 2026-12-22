/**
 * JWE Decode operation.
 *
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import OperationError from "../errors/OperationError.mjs";
import { decodeProtectedHeader } from "jose";

/**
 * JWE Decode operation
 */
class JWEDecode extends Operation {

    /**
     * JWEDecode constructor
     */
    constructor() {
        super();

        this.name = "JWE Decode";
        this.module = "JWE";
        this.description = "Splits a compact JSON Web Encryption token into its protected header and ciphertext parts. This does not decrypt the token or check it.";
        this.infoURL = "https://wikipedia.org/wiki/JSON_Web_Encryption";
        this.inputType = "string";
        this.outputType = "JSON";
        this.args = [];
        this.checks = [
            {
                pattern: "^[A-Za-z0-9_-]*\\.[A-Za-z0-9_-]*\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+$",
                flags: "",
                args: []
            }
        ];
    }

    /**
     * @param {string} input
     * @param {Object[]} args
     * @returns {Object}
     */
    run(input, args) {
        const token = input.trim();
        const parts = token.split(".");
        if (parts.length !== 5) {
            throw new OperationError("Input is not a compact JWE.");
        }
        try {
            return {
                protected: decodeProtectedHeader(token),
                encryptedKey: parts[1],
                iv: parts[2],
                ciphertext: parts[3],
                tag: parts[4]
            };
        } catch (err) {
            throw new OperationError(`Could not decode the token. ${err.message}`);
        }
    }

}

export default JWEDecode;

/**
 * JWE Decrypt operation.
 *
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import OperationError from "../errors/OperationError.mjs";
import { compactDecrypt } from "jose";
import { importJWEKey, JWE_ALGS, JWE_ENCS, JWE_KEY_ENCODINGS } from "../lib/JWE.mjs";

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
 * JWE Decrypt operation
 */
class JWEDecrypt extends Operation {

    /**
     * JWEDecrypt constructor
     */
    constructor() {
        super();

        this.name = "JWE Decrypt";
        this.module = "JWE";
        this.description = "Decrypts a compact JSON Web Encryption token. RSA-OAEP-256 expects a PEM private key. The other algorithms expect the same symmetric key that was used to encrypt.";
        this.infoURL = "https://wikipedia.org/wiki/JSON_Web_Encryption";
        this.inputType = "string";
        this.outputType = "ArrayBuffer";
        this.args = [
            {
                name: "Key",
                type: "text",
                value: ""
            },
            {
                name: "Key encoding",
                type: "option",
                value: JWE_KEY_ENCODINGS
            },
            {
                name: "Key algorithm",
                type: "option",
                value: JWE_ALGS
            },
            {
                name: "Content encryption",
                type: "option",
                value: JWE_ENCS
            }
        ];
    }

    /**
     * @param {string} input
     * @param {Object[]} args
     * @returns {ArrayBuffer}
     */
    async run(input, args) {
        const [keyText, encoding, alg, enc] = args;
        const token = input.trim();
        if (token.split(".").length !== 5) {
            throw new OperationError("Input is not a compact JWE.");
        }
        try {
            const key = await importJWEKey(keyText, encoding, alg, enc, "decrypt");
            const { plaintext } = await compactDecrypt(token, key);
            return copyBuffer(plaintext);
        } catch (err) {
            if (err?.type === "OperationError") throw err;
            throw new OperationError(`Could not decrypt the token. ${err.message}`);
        }
    }

}

export default JWEDecrypt;

/**
 * JWE Encrypt operation.
 *
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import OperationError from "../errors/OperationError.mjs";
import { CompactEncrypt } from "jose";
import { importJWEKey, JWE_ALGS, JWE_ENCS, JWE_KEY_ENCODINGS } from "../lib/JWE.mjs";

/**
 * JWE Encrypt operation
 */
class JWEEncrypt extends Operation {

    /**
     * JWEEncrypt constructor
     */
    constructor() {
        super();

        this.name = "JWE Encrypt";
        this.module = "JWE";
        this.description = "Encrypts data as a compact JSON Web Encryption token.<br><br>Direct encryption (dir) uses the key as the content key. A128KW and A256KW wrap a random content key with a 16-byte or 32-byte key. RSA-OAEP-256 encrypts to a PEM public key. Each run uses a fresh initialisation vector, so the token changes.";
        this.infoURL = "https://wikipedia.org/wiki/JSON_Web_Encryption";
        this.inputType = "ArrayBuffer";
        this.outputType = "string";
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
     * @param {ArrayBuffer} input
     * @param {Object[]} args
     * @returns {string}
     */
    async run(input, args) {
        const [keyText, encoding, alg, enc] = args;
        try {
            const key = await importJWEKey(keyText, encoding, alg, enc, "encrypt");
            return await new CompactEncrypt(new Uint8Array(input))
                .setProtectedHeader({ alg, enc })
                .encrypt(key);
        } catch (err) {
            if (err?.type === "OperationError") throw err;
            throw new OperationError(`Could not encrypt the data. ${err.message}`);
        }
    }

}

export default JWEEncrypt;

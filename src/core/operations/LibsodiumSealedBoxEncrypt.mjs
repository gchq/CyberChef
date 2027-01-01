/**
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import sodium from "libsodium-wrappers";
import Operation from "../Operation.mjs";
import OperationError from "../errors/OperationError.mjs";
import { decodeKey } from "../lib/Libsodium.mjs";

/**
 * Libsodium Sealed Box Encrypt operation
 */
class LibsodiumSealedBoxEncrypt extends Operation {

    /**
     * LibsodiumSealedBoxEncrypt constructor
     */
    constructor() {
        super();

        this.name = "Libsodium Sealed Box Encrypt";
        this.module = "Libsodium";
        this.description = "Encrypts data anonymously for a recipient using libsodium's sealed box format (X25519 and XSalsa20-Poly1305). Enter the recipient's 32-byte X25519 public key as Hex or standard padded Base64.<br><br>The output is raw sealed box ciphertext. Add To Base64 or To Hex to copy it as text.";
        this.infoURL = "https://doc.libsodium.org/public-key_cryptography/sealed_boxes";
        this.inputType = "ArrayBuffer";
        this.outputType = "ArrayBuffer";
        this.args = [
            {
                name: "Recipient public key",
                type: "string",
                value: "",
                allowEmpty: false
            }
        ];
    }

    /**
     * @param {ArrayBuffer} input
     * @param {Object[]} args
     * @returns {Promise<ArrayBuffer>}
     */
    async run(input, args) {
        const publicKey = await decodeKey(args[0], "Recipient public key");
        const message = new Uint8Array(input);

        try {
            return sodium.crypto_box_seal(message, publicKey).buffer;
        } catch (err) {
            if (err.message !== "invalid usage") throw err;
            throw new OperationError("Unable to encrypt with the recipient public key.");
        }
    }

}

export default LibsodiumSealedBoxEncrypt;

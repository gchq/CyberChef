/**
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import sodium from "libsodium-wrappers";
import Operation from "../Operation.mjs";
import OperationError from "../errors/OperationError.mjs";
import { decodeKey } from "../lib/Libsodium.mjs";

/**
 * Libsodium Sealed Box Decrypt operation
 */
class LibsodiumSealedBoxDecrypt extends Operation {

    /**
     * LibsodiumSealedBoxDecrypt constructor
     */
    constructor() {
        super();

        this.name = "Libsodium Sealed Box Decrypt";
        this.module = "Libsodium";
        this.description = "Decrypts a libsodium sealed box using the recipient's 32-byte X25519 private key in Hex or standard padded Base64. The recipient's public key is derived from the private key.<br><br>The input is raw sealed box ciphertext. Use From Base64 or From Hex first if it was encoded as text.";
        this.infoURL = "https://doc.libsodium.org/public-key_cryptography/sealed_boxes";
        this.inputType = "ArrayBuffer";
        this.outputType = "ArrayBuffer";
        this.args = [
            {
                name: "Recipient private key",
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
        const privateKey = await decodeKey(args[0], "Recipient private key");
        const minLength = sodium.crypto_box_SEALBYTES;
        if (input.byteLength < minLength) {
            throw new OperationError(`Sealed box ciphertext must be at least ${minLength} bytes.`);
        }

        const publicKey = sodium.crypto_scalarmult_base(privateKey);
        const ciphertext = new Uint8Array(input);
        try {
            return sodium.crypto_box_seal_open(ciphertext, publicKey, privateKey).buffer;
        } catch (err) {
            if (err.message !== "incorrect key pair for the given ciphertext") throw err;
            throw new OperationError("Unable to decrypt the sealed box with the recipient private key.");
        }
    }

}

export default LibsodiumSealedBoxDecrypt;

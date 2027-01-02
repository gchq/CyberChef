/**
 * @author Leon Zandman [leon@wirwar.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import { cryptNotice } from "../lib/Crypt.mjs";
import { CONTEXT_ENCODINGS, checkLength, parseContext, parseHex, parsePublicKey } from "../lib/PqcKeys.mjs";

/**
 * ML-DSA Verify operation
 */
class MLDSAVerify extends Operation {

    /**
     * MLDSAVerify constructor
     */
    constructor() {
        super();

        this.name = "ML-DSA Verify";
        this.module = "PublicKey";
        this.description = `Verifies the ML-DSA (FIPS 204, formerly known as Dilithium) signature of a message with the public key. ML-DSA is a post-quantum digital signature algorithm.<br><br>The input is the message itself, not a hash of it. This is pure ML-DSA; the pre-hash variant HashML-DSA is not supported.<br><br>The public key is in PEM format or is raw hex. The key determines the parameter set (ML-DSA-44, ML-DSA-65 or ML-DSA-87). The signature is in hex. The context must be the one that was used to sign the message.<br><br>The output is <code>Verified OK</code> or <code>Verification Failure</code>.<br><br>${cryptNotice}`;
        this.infoURL = "https://wikipedia.org/wiki/ML-DSA";
        this.inputType = "ArrayBuffer";
        this.outputType = "string";
        this.args = [
            {
                name: "Public key",
                type: "text",
                value: "",
                hint: "PEM or hex",
                allowEmpty: false,
                maxLength: 32768
            },
            {
                name: "Signature",
                type: "text",
                value: "",
                hint: "Hex",
                allowEmpty: false,
                maxLength: 32768
            },
            {
                name: "Context",
                type: "toggleString",
                value: "",
                hint: "Optional, at most 255 bytes",
                toggleValues: CONTEXT_ENCODINGS,
                maxLength: 1024
            }
        ];
    }

    /**
     * @param {ArrayBuffer} input - The message
     * @param {Object[]} args
     * @returns {string}
     */
    run(input, args) {
        const [publicKeyText, signatureHex, contextArg] = args;
        const { params, publicKey } = parsePublicKey(publicKeyText, "ML-DSA");

        const signature = parseHex(signatureHex, "Signature");
        checkLength(signature, params, "signature", "signature");
        const context = parseContext(contextArg);

        const verified = params.noble.verify(signature, new Uint8Array(input), publicKey, { context });
        return verified ? "Verified OK" : "Verification Failure";
    }

}

export default MLDSAVerify;

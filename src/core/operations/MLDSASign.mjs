/**
 * @author Leon Zandman [leon@wirwar.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import OperationError from "../errors/OperationError.mjs";
import { cryptNotice } from "../lib/Crypt.mjs";
import { toHexFast } from "../lib/Hex.mjs";
import { CONTEXT_ENCODINGS, parseContext, parsePrivateKey } from "../lib/PqcKeys.mjs";

/**
 * ML-DSA Sign operation
 */
class MLDSASign extends Operation {

    /**
     * MLDSASign constructor
     */
    constructor() {
        super();

        this.name = "ML-DSA Sign";
        this.module = "PublicKey";
        this.description = `Signs a message with an ML-DSA (FIPS 204, formerly known as Dilithium) private key. ML-DSA is a post-quantum digital signature algorithm.<br><br>The input is the message itself, not a hash of it. This is pure ML-DSA; the pre-hash variant HashML-DSA is not supported. The output is the signature in hex.<br><br>The private key is in PEM format (PKCS#8, not encrypted) or is the raw expanded key in hex. The key determines the parameter set (ML-DSA-44, ML-DSA-65 or ML-DSA-87).<br><br>The context is optional. It binds the signature to a purpose, and the same context is needed to verify the signature.<br><br>By default the signature includes fresh randomness, so it is different each time. A deterministic signature is always the same for the same message, key and context.<br><br>${cryptNotice}`;
        this.infoURL = "https://wikipedia.org/wiki/ML-DSA";
        this.inputType = "ArrayBuffer";
        this.outputType = "string";
        this.args = [
            {
                name: "Private key",
                type: "text",
                value: "",
                hint: "PEM or hex",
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
            },
            {
                name: "Deterministic",
                type: "boolean",
                value: false
            }
        ];
    }

    /**
     * @param {ArrayBuffer} input - The message
     * @param {Object[]} args
     * @returns {string}
     */
    run(input, args) {
        const [privateKey, contextArg, deterministic] = args;
        const { params, secretKey } = parsePrivateKey(privateKey, "ML-DSA");
        const context = parseContext(contextArg);

        const extraEntropy = deterministic ? false : crypto.getRandomValues(new Uint8Array(params.noble.lengths.signRand));

        const message = new Uint8Array(input);
        const signature = params.noble.sign(message, secretKey, { context, extraEntropy });

        // A damaged expanded key can pass the checks of the key and give a signature that does not verify
        if (!params.noble.verify(signature, message, params.noble.getPublicKey(secretKey), { context }))
            throw new OperationError(`Invalid ${params.name} private key: the key is corrupt.`);

        return toHexFast(signature);
    }

}

export default MLDSASign;

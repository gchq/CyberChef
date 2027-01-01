/**
 * @author Leon Zandman [leon@wirwar.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import { cryptNotice } from "../lib/Crypt.mjs";
import { toHexFast } from "../lib/Hex.mjs";
import { checkLength, getParameterSet, parseHex, toPrivatePem, toPublicPem } from "../lib/PqcKeys.mjs";

/**
 * Generate ML-DSA Key Pair operation
 */
class GenerateMLDSAKeyPair extends Operation {

    /**
     * GenerateMLDSAKeyPair constructor
     */
    constructor() {
        super();

        this.name = "Generate ML-DSA Key Pair";
        this.module = "PublicKey";
        this.description = `Generates a key pair for ML-DSA (FIPS 204, formerly known as Dilithium), a post-quantum digital signature algorithm.<br><br>PEM output has the private key in PKCS#8 format, with both the seed and the expanded key. Hex output has the raw public key and the raw expanded private key.<br><br>The input is ignored. The seed is optional and makes the result reproducible, for example to check test vectors. It is 32 bytes in hex: the value <code>ξ</code> (xi) of FIPS 204. Leave it empty to generate a random key pair.<br><br>${cryptNotice}`;
        this.infoURL = "https://wikipedia.org/wiki/ML-DSA";
        this.inputType = "string";
        this.outputType = "string";
        this.args = [
            {
                name: "Parameter set",
                type: "option",
                value: ["ML-DSA-44", "ML-DSA-65", "ML-DSA-87"],
                defaultIndex: 1
            },
            {
                name: "Output format",
                type: "option",
                value: ["PEM", "Hex"]
            },
            {
                name: "Seed",
                type: "string",
                value: "",
                hint: "Optional, 32 bytes in hex",
                maxLength: 256
            }
        ];
    }

    /**
     * @param {string} input
     * @param {Object[]} args
     * @returns {string}
     */
    run(input, args) {
        const [parameterSet, outputFormat, seedHex] = args;
        const params = getParameterSet(parameterSet);

        let seed;
        if (seedHex.trim().length) {
            seed = parseHex(seedHex, "Seed");
            checkLength(seed, params, "seed", "seed");
        } else {
            seed = crypto.getRandomValues(new Uint8Array(params.noble.lengths.seed));
        }

        const { publicKey, secretKey } = params.noble.keygen(seed);

        if (outputFormat === "Hex")
            return `Public key: ${toHexFast(publicKey)}\nPrivate key: ${toHexFast(secretKey)}`;
        return toPublicPem(params, publicKey) + "\n" + toPrivatePem(params, seed, secretKey);
    }

}

export default GenerateMLDSAKeyPair;

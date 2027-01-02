/**
 * @author Leon Zandman [leon@wirwar.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import { cryptNotice } from "../lib/Crypt.mjs";
import { toHexFast } from "../lib/Hex.mjs";
import { checkLength, parseHex, parsePrivateKey } from "../lib/PqcKeys.mjs";

/**
 * ML-KEM Decapsulate operation
 */
class MLKEMDecapsulate extends Operation {

    /**
     * MLKEMDecapsulate constructor
     */
    constructor() {
        super();

        this.name = "ML-KEM Decapsulate";
        this.module = "PublicKey";
        this.description = `Recovers the shared secret from an ML-KEM (FIPS 203, formerly known as Kyber) ciphertext with the private key.<br><br>ML-KEM agrees on a random shared secret. It does not encrypt a message.<br><br>The input is the ciphertext in hex. The private key is in PEM format (PKCS#8, not encrypted) or is the raw expanded key in hex. The key determines the parameter set (ML-KEM-512, ML-KEM-768 or ML-KEM-1024).<br><br>A wrong key or a modified ciphertext does not give an error if the lengths are right. As the standard requires, the result is then a different shared secret (implicit rejection).<br><br>${cryptNotice}`;
        this.infoURL = "https://wikipedia.org/wiki/ML-KEM";
        this.inputType = "string";
        this.outputType = "string";
        this.args = [
            {
                name: "Private key",
                type: "text",
                value: "",
                hint: "PEM or hex",
                allowEmpty: false,
                maxLength: 32768
            }
        ];
    }

    /**
     * @param {string} input - The ciphertext in hex
     * @param {Object[]} args
     * @returns {string}
     */
    run(input, args) {
        const [privateKey] = args;
        const { params, secretKey } = parsePrivateKey(privateKey, "ML-KEM");

        const cipherText = parseHex(input, "Ciphertext");
        checkLength(cipherText, params, "cipherText", "ciphertext");

        return toHexFast(params.noble.decapsulate(cipherText, secretKey));
    }

}

export default MLKEMDecapsulate;

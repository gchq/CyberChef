/**
 * @author Leon Zandman [leon@wirwar.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import { cryptNotice } from "../lib/Crypt.mjs";
import { toHexFast } from "../lib/Hex.mjs";
import { checkLength, parseHex, parsePublicKey } from "../lib/PqcKeys.mjs";

/**
 * ML-KEM Encapsulate operation
 */
class MLKEMEncapsulate extends Operation {

    /**
     * MLKEMEncapsulate constructor
     */
    constructor() {
        super();

        this.name = "ML-KEM Encapsulate";
        this.module = "PublicKey";
        this.description = `Generates a shared secret and encapsulates it with an ML-KEM (FIPS 203, formerly known as Kyber) public key. The owner of the private key recovers the same shared secret from the ciphertext with the ML-KEM Decapsulate operation.<br><br>ML-KEM agrees on a random shared secret. It does not encrypt a message.<br><br>The input is the public key, in PEM format or as raw hex. The key determines the parameter set (ML-KEM-512, ML-KEM-768 or ML-KEM-1024).<br><br>The randomness is optional and makes the result reproducible, for example to check test vectors. It is 32 bytes in hex: the value <code>m</code> of FIPS 203. Leave it empty to use random bytes.<br><br>${cryptNotice}`;
        this.infoURL = "https://wikipedia.org/wiki/ML-KEM";
        this.inputType = "string";
        this.outputType = "string";
        this.args = [
            {
                name: "Randomness",
                type: "string",
                value: "",
                hint: "Optional, 32 bytes in hex",
                maxLength: 256
            }
        ];
    }

    /**
     * @param {string} input - The public key
     * @param {Object[]} args
     * @returns {string}
     */
    run(input, args) {
        const [randomnessHex] = args;
        const { params, publicKey } = parsePublicKey(input, "ML-KEM");

        let randomness;
        if (randomnessHex.trim().length) {
            randomness = parseHex(randomnessHex, "Randomness");
            checkLength(randomness, params, "msgRand", "randomness");
        } else {
            randomness = crypto.getRandomValues(new Uint8Array(params.noble.lengths.msgRand));
        }

        const { cipherText, sharedSecret } = params.noble.encapsulate(publicKey, randomness);

        return `Ciphertext: ${toHexFast(cipherText)}\nShared secret: ${toHexFast(sharedSecret)}`;
    }

}

export default MLKEMEncapsulate;

/**
 * Shared key handling for JSON Web Encryption.
 *
 * @license Apache-2.0
 */

import OperationError from "../errors/OperationError.mjs";
import Utils from "../Utils.mjs";
import { fromHex } from "./Hex.mjs";
import { importPKCS8, importSPKI } from "jose";

export const JWE_KEY_ENCODINGS = ["UTF-8", "Hex", "PEM"];
export const JWE_ALGS = ["dir", "A128KW", "A256KW", "RSA-OAEP-256"];
export const JWE_ENCS = ["A256GCM", "A128GCM"];

/**
 * Byte length of a symmetric JWE key.
 *
 * @param {string} alg
 * @param {string} enc
 * @returns {number}
 */
function expectedKeyLength(alg, enc) {
    if (alg === "A128KW") return 16;
    if (alg === "A256KW") return 32;
    if (alg === "dir" && enc === "A128GCM") return 16;
    if (alg === "dir" && enc === "A256GCM") return 32;
    throw new OperationError(`Unsupported key wrapping algorithm: ${alg}`);
}

/**
 * Turn the recipe key into the value jose expects.
 *
 * @param {string} keyText
 * @param {string} encoding
 * @param {string} alg
 * @param {string} enc
 * @param {string} purpose - "encrypt" or "decrypt"
 * @returns {Promise<Uint8Array|CryptoKey>}
 */
export async function importJWEKey(keyText, encoding, alg, enc, purpose) {
    if (alg === "RSA-OAEP-256") {
        if (encoding !== "PEM") {
            throw new OperationError("RSA-OAEP-256 requires a PEM key.");
        }
        try {
            return purpose === "encrypt" ?
                await importSPKI(keyText, alg) :
                await importPKCS8(keyText, alg);
        } catch (err) {
            throw new OperationError(`Could not read the PEM key. ${err.message}`);
        }
    }

    if (encoding === "PEM") {
        throw new OperationError("PEM keys are only used with RSA-OAEP-256.");
    }

    let bytes;
    if (encoding === "Hex") {
        bytes = Uint8Array.from(fromHex(keyText));
        if (bytes.some(b => Number.isNaN(b))) {
            throw new OperationError("Key is not valid hex.");
        }
    } else if (encoding === "UTF-8") {
        bytes = Uint8Array.from(Utils.strToUtf8ByteArray(keyText));
    } else {
        throw new OperationError(`Unsupported key encoding: ${encoding}`);
    }

    const expected = expectedKeyLength(alg, enc);
    if (bytes.length !== expected) {
        throw new OperationError(`${alg} with ${enc} needs a ${expected}-byte key. The key is ${bytes.length} bytes.`);
    }
    return bytes;
}

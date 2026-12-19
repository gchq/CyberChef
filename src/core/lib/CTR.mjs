/**
 * CTR mode helpers.
 *
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import forge from "node-forge";
import OperationError from "../errors/OperationError.mjs";

/**
 * Increments a 16 byte counter by one, treating it as a single 128-bit
 * big-endian integer. The counter wraps around to zero on overflow.
 *
 * @param {Uint8Array} counter - Modified in place
 */
function incrementCounter(counter) {
    for (let i = counter.length - 1; i >= 0; i--) {
        counter[i] = (counter[i] + 1) & 0xff;
        if (counter[i] !== 0) break;
    }
}

/**
 * Encrypts or decrypts data using AES in CTR mode. The operation is its own
 * inverse, so the same function serves both directions.
 *
 * This implementation increments the full 128-bit counter as a big-endian
 * integer, matching OpenSSL, Crypto++ and other reference implementations.
 * The CTR mode provided by node-forge only increments the least significant
 * 32 bits of the counter and drops any carry, producing a different keystream
 * whenever the counter crosses that boundary (most visibly when the IV ends
 * in 0xffffffff and rolls over).
 *
 * @param {string} key - The key as a binary string (16, 24 or 32 bytes)
 * @param {string} iv - The initial counter value as a binary string. Must be at
 *      least 16 bytes; additional bytes are ignored, matching the behaviour of
 *      the node-forge CTR mode this replaces.
 * @param {string} input - The plaintext or ciphertext as a binary string
 * @returns {string} The ciphertext or plaintext as a binary string
 *
 * @throws {OperationError} if the IV is shorter than 16 bytes
 */
export function aesCtr(key, iv, input) {
    if (iv.length < 16) {
        throw new OperationError(`Invalid IV length: ${iv.length} bytes

CTR mode requires an IV of at least 16 bytes.`);
    }

    if (input.length === 0) return "";

    const numBlocks = Math.ceil(input.length / 16),
        counterStream = new Uint8Array(numBlocks * 16),
        counter = new Uint8Array(16);

    for (let i = 0; i < 16; i++) {
        counter[i] = iv.charCodeAt(i) & 0xff;
    }

    for (let block = 0; block < numBlocks; block++) {
        counterStream.set(counter, block * 16);
        incrementCounter(counter);
    }

    // Encrypt the counter values with AES-ECB to produce the keystream.
    // The counter stream is always block-aligned, so no padding is needed.
    let counterBytes = "";
    for (let i = 0; i < counterStream.length; i++) {
        counterBytes += String.fromCharCode(counterStream[i]);
    }

    const cipher = forge.cipher.createCipher("AES-ECB", key);
    cipher.start({iv: iv});
    cipher.mode.pad = function() {
        return true;
    };
    cipher.mode.unpad = function() {
        return true;
    };
    cipher.update(forge.util.createBuffer(counterBytes));
    cipher.finish();

    const keystream = cipher.output.getBytes();
    let output = "";
    for (let i = 0; i < input.length; i++) {
        output += String.fromCharCode(
            (input.charCodeAt(i) ^ keystream.charCodeAt(i)) & 0xff
        );
    }

    return output;
}

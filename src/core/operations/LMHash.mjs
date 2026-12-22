/**
 * @author n1474335 [n1474335@gmail.com]
 * @copyright Crown Copyright 2022
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import forge from "node-forge";

/**
 * The LAN Manager hashing algorithm only uses the first 14 characters of the
 * uppercased password.
 */
const LM_HASH_MAX_LENGTH = 14;
const LM_HASH_MAGIC = "KGS!@#$%";

/**
 * Expands a 7-byte LM hash key into an 8-byte DES key.
 *
 * @param {Uint8Array} key56
 * @returns {Uint8Array}
 */
function expandKey(key56) {
    const key64 = new Uint8Array(8);
    for (let byteIndex = 0; byteIndex < 8; byteIndex++) {
        let value = 0;
        for (let bit = 0; bit < 7; bit++) {
            const sourceBit = byteIndex * 7 + bit;
            const sourceByte = key56[sourceBit >> 3];
            const sourceMask = 1 << (7 - (sourceBit & 7));
            value = (value << 1) | ((sourceByte & sourceMask) ? 1 : 0);
        }
        key64[byteIndex] = value << 1;
    }
    return key64;
}

/**
 * Sets odd parity bits on a DES key.
 *
 * @param {Uint8Array} key
 * @returns {Uint8Array}
 */
function setOddParity(key) {
    for (let i = 0; i < key.length; i++) {
        let parity = 1;
        for (let bit = 1; bit < 8; bit++) {
            parity ^= (key[i] >> bit) & 1;
        }
        key[i] |= parity;
    }
    return key;
}

/**
 * Encrypts the LM hash magic value with one DES key.
 *
 * @param {Uint8Array} key
 * @returns {string}
 */
function encryptBlock(key) {
    const cipher = forge.cipher.createCipher("DES-ECB", String.fromCharCode(...key));
    cipher.start();
    cipher.update(forge.util.createBuffer(LM_HASH_MAGIC));
    cipher.finish(() => true);
    return cipher.output.toHex().toUpperCase();
}

/**
 * Generates an LM hash from a normalized input.
 *
 * @param {string} input
 * @returns {string}
 */
function lmHash(input) {
    const bytes = new Uint8Array(LM_HASH_MAX_LENGTH);
    for (let i = 0; i < input.length; i++) {
        bytes[i] = input.charCodeAt(i) & 0xFF;
    }

    return [bytes.slice(0, 7), bytes.slice(7, 14)]
        .map(half => encryptBlock(setOddParity(expandKey(half))))
        .join("");
}

/**
 * LM Hash operation
 */
class LMHash extends Operation {

    /**
     * LMHash constructor
     */
    constructor() {
        super();

        this.name = "LM Hash";
        this.module = "Crypto";
        this.description = "An LM Hash, or LAN Manager Hash, is a deprecated way of storing passwords on old Microsoft operating systems. It is particularly weak and can be cracked in seconds on modern hardware using rainbow tables.";
        this.infoURL = "https://wikipedia.org/wiki/LAN_Manager#Password_hashing_algorithm";
        this.inputType = "string";
        this.outputType = "string";
        this.args = [];
    }

    /**
     * @param {string} input
     * @param {Object[]} args
     * @returns {string}
     */
    run(input, args) {
        // Uppercase *before* truncating to 14 characters. Some characters
        // expand when uppercased (e.g. "ß" -> "SS"), so truncating first would
        // overflow the 14-byte LM hash buffer and throw a RangeError for such
        // inputs (#1807). Normalising here preserves the 14-byte invariant
        // and leaves every ASCII input's hash unchanged.
        const password = input.toUpperCase().slice(0, LM_HASH_MAX_LENGTH);
        return lmHash(password);
    }

}

export default LMHash;

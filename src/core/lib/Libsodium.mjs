/**
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import sodium from "libsodium-wrappers";
import OperationError from "../errors/OperationError.mjs";

/**
 * Decodes a raw X25519 key from Hex or standard padded Base64.
 *
 * @param {string} value
 * @param {string} name
 * @returns {Promise<Uint8Array>}
 */
export async function decodeKey(value, name) {
    if (typeof value === "string") {
        if (value.length === 64 && /^[0-9a-f]{64}$/i.test(value)) {
            await sodium.ready;
            return sodium.from_hex(value);
        }

        if (value.length === 44 && /^[A-Za-z0-9+/]{43}=$/.test(value)) {
            await sodium.ready;
            try {
                return sodium.from_base64(value, sodium.base64_variants.ORIGINAL);
            } catch (err) {
                if (err.message !== "invalid input") throw err;
            }
        }
    }

    throw new OperationError(`${name} must be a 32-byte X25519 key encoded as Hex or Base64.`);
}

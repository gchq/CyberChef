/**
 * Base10 functions.
 *
 * @author Leon Zandman [leon@wirwar.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import OperationError from "../errors/OperationError.mjs";
import { toHexFast } from "./Hex.mjs";

/**
 * The Base10 formats.
 */
export const FORMATS = ["Single integer", "FIDO"];

/**
 * The largest number of bytes that is converted as a single integer.
 * The conversion between a large integer and its digits takes more than linear time.
 */
export const MAX_INTEGER_BYTES = 100000;

/**
 * The number of bytes in a full chunk of the FIDO format.
 */
const FIDO_CHUNK_BYTES = 7;

/**
 * The number of digits in a full chunk of the FIDO format.
 */
const FIDO_CHUNK_DIGITS = 17;

/**
 * The number of digits that one byte takes on average.
 */
const DIGITS_PER_BYTE = Math.log10(256);

/**
 * Returns the number of digits that encodes the given number of bytes.
 *
 * @param {number} byteCount
 * @returns {number}
 */
function digitCount(byteCount) {
    return Math.ceil(byteCount * DIGITS_PER_BYTE);
}

/**
 * Returns the number of bytes that the given number of digits encodes.
 * Throws if no number of bytes is encoded as that many digits.
 *
 * @param {number} digits
 * @returns {number}
 */
function byteCount(digits) {
    const bytes = Math.floor(digits / DIGITS_PER_BYTE);
    if (digitCount(bytes) !== digits) {
        throw new OperationError(`Invalid Base10 length (${digits}): no whole number of bytes takes that many digits.`);
    }
    return bytes;
}

/**
 * Encodes bytes as one little-endian integer, with leading zeros to a fixed number of digits.
 *
 * @param {Uint8Array} data
 * @returns {string}
 */
function encodeInteger(data) {
    if (data.length === 0) return "";

    const bigEndian = Uint8Array.from(data).reverse();
    const value = BigInt("0x" + toHexFast(bigEndian));
    return value.toString().padStart(digitCount(data.length), "0");
}

/**
 * Decodes the digits of one little-endian integer.
 *
 * @param {string} digits
 * @returns {Uint8Array}
 */
function decodeInteger(digits) {
    const length = byteCount(digits.length);
    const data = new Uint8Array(length);
    if (length === 0) return data;

    const hex = BigInt(digits).toString(16);
    if (hex.length > length * 2) {
        throw new OperationError(`Invalid Base10 data: the value takes more than ${length * 8} bits.`);
    }

    // The hex string is big-endian and has no leading zeros: read it from its end
    for (let i = 0, end = hex.length; end > 0; i++, end -= 2) {
        data[i] = parseInt(hex.substring(Math.max(end - 2, 0), end), 16);
    }
    return data;
}

/**
 * Encodes bytes to Base10.
 *
 * "Single integer" reads the data as one little-endian integer.
 * "FIDO" encodes every 7 bytes as 17 digits (digitEncode in the CTAP specification).
 *
 * @param {Uint8Array} data
 * @param {string} format - One of FORMATS
 * @returns {string}
 */
export function toBase10(data, format) {
    if (format === "FIDO") {
        let output = "";
        for (let i = 0; i < data.length; i += FIDO_CHUNK_BYTES) {
            output += encodeInteger(data.subarray(i, i + FIDO_CHUNK_BYTES));
        }
        return output;
    }

    if (data.length > MAX_INTEGER_BYTES) {
        throw new OperationError(`The input is too long: the "Single integer" format takes at most ${MAX_INTEGER_BYTES} bytes.`);
    }
    return encodeInteger(data);
}

/**
 * Decodes Base10 digits to bytes.
 *
 * @param {string} digits
 * @param {string} format - One of FORMATS
 * @returns {Uint8Array}
 */
export function fromBase10(digits, format) {
    const invalid = digits.match(/[^0-9]/);
    if (invalid) {
        throw new OperationError(`Invalid Base10 character at position ${invalid.index}: only the digits 0-9 are allowed.`);
    }

    if (format === "FIDO") {
        const chunks = Math.floor(digits.length / FIDO_CHUNK_DIGITS);
        const rest = digits.length % FIDO_CHUNK_DIGITS;
        const data = new Uint8Array(chunks * FIDO_CHUNK_BYTES + byteCount(rest));
        for (let i = 0; i * FIDO_CHUNK_DIGITS < digits.length; i++) {
            const chunk = digits.substring(i * FIDO_CHUNK_DIGITS, (i + 1) * FIDO_CHUNK_DIGITS);
            data.set(decodeInteger(chunk), i * FIDO_CHUNK_BYTES);
        }
        return data;
    }

    if (digits.length > digitCount(MAX_INTEGER_BYTES)) {
        throw new OperationError(`The input is too long: the "Single integer" format takes at most ${digitCount(MAX_INTEGER_BYTES)} digits.`);
    }
    return decodeInteger(digits);
}

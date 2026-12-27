/**
 * Public key resources.
 *
 * @author n1474335 [n1474335@gmail.com]
 * @copyright Crown Copyright 2016
 * @license Apache-2.0
 */

import r from "jsrsasign";
import { toHex, fromHex } from "./Hex.mjs";

/**
 * Algorithm OIDs that are missing from jsrsasign's OID table, named in the
 * same style as the entries it already has (e.g. aes128-CBC, aes256-CBC).
 */
r.KJUR.asn1.x509.OID.registerOIDs({
    "aes192-CBC": "2.16.840.1.101.3.4.1.22",
    "aes128-GCM": "2.16.840.1.101.3.4.1.6",
    "aes192-GCM": "2.16.840.1.101.3.4.1.26",
    "aes256-GCM": "2.16.840.1.101.3.4.1.46",
    "aes128-wrap": "2.16.840.1.101.3.4.1.5",
    "aes192-wrap": "2.16.840.1.101.3.4.1.25",
    "aes256-wrap": "2.16.840.1.101.3.4.1.45",
    "pwriKEK": "1.2.840.113549.1.9.16.3.9",
    "dhSinglePass-stdDH-sha1kdf-scheme": "1.3.133.16.840.63.0.2",
    "dhSinglePass-stdDH-sha224kdf-scheme": "1.3.132.1.11.0",
    "dhSinglePass-stdDH-sha256kdf-scheme": "1.3.132.1.11.1",
    "dhSinglePass-stdDH-sha384kdf-scheme": "1.3.132.1.11.2",
    "dhSinglePass-stdDH-sha512kdf-scheme": "1.3.132.1.11.3",
});

/**
 * Formats Distinguished Name (DN) objects to strings.
 *
 * @param {Object} dnObj
 * @param {number} indent
 * @returns {string}
 */
export function formatDnObj(dnObj, indent) {
    let output = "";

    const maxKeyLen = dnObj.array.reduce((max, item) => {
        return item[0].type.length > max ? item[0].type.length : max;
    }, 0);

    for (let i = 0; i < dnObj.array.length; i++) {
        if (!dnObj.array[i].length) continue;

        const key = dnObj.array[i][0].type;
        const value = dnObj.array[i][0].value;
        const str = `${key.padEnd(maxKeyLen, " ")} = ${value}\n`;

        output += str.padStart(indent + str.length, " ");
    }

    return output.slice(0, -1);
}


/**
 * Formats byte strings by adding line breaks and delimiters.
 *
 * @param {string} byteStr
 * @param {number} length - Line width
 * @param {number} indent
 * @returns {string}
 */
export function formatByteStr(byteStr, length, indent) {
    byteStr = toHex(fromHex(byteStr), ":");
    length = length * 3;
    let output = "";

    for (let i = 0; i < byteStr.length; i += length) {
        const str = byteStr.slice(i, i + length) + "\n";
        if (i === 0) {
            output += str;
        } else {
            output += str.padStart(indent + str.length, " ");
        }
    }

    return output.slice(0, output.length-1);
}


/**
 * Formats a UTCTime (YYMMDDHHMM[SS]Z) or GeneralizedTime (YYYYMMDDHHMMSS[.fff]Z)
 * string as dd/mm/yyyy hh:mm:ss. Unrecognised strings are returned unchanged.
 *
 * @param {string} dateStr
 * @returns {string}
 */
export function formatDate(dateStr) {
    const m = /^(\d{10}|\d{12}|\d{14})(?:\.\d+)?Z$/.exec(dateStr);
    if (!m) return dateStr;

    let d = m[1];
    if (d.length !== 14) { // UTCTime
        d = (d[0] < "5" ? "20" : "19") + d;
    }
    return `${d.slice(6, 8)}/${d.slice(4, 6)}/${d.slice(0, 4)} ${d.slice(8, 10)}:${d.slice(10, 12)}:${d.slice(12, 14) || "00"}`;
}

/**
 * Post-quantum key resources: reading and writing ML-KEM (FIPS 203) and ML-DSA (FIPS 204) keys.
 *
 * @author Leon Zandman [leon@wirwar.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import { ml_kem512 as mlKem512, ml_kem768 as mlKem768, ml_kem1024 as mlKem1024 } from "@noble/post-quantum/ml-kem.js";
import { ml_dsa44 as mlDsa44, ml_dsa65 as mlDsa65, ml_dsa87 as mlDsa87 } from "@noble/post-quantum/ml-dsa.js";
import { shake256 } from "@noble/hashes/sha3.js";
import OperationError from "../errors/OperationError.mjs";
import { fromBase64, toBase64 } from "./Base64.mjs";
import { fromHex } from "./Hex.mjs";
import Utils from "../Utils.mjs";

/**
 * The supported parameter sets.
 *
 * `noble` is the implementation. Its `lengths` property holds the sizes in bytes of the
 * `seed`, `publicKey` and `secretKey`, and of the `cipherText` and `msgRand` (ML-KEM) or the
 * `signature` (ML-DSA).
 */
export const PQC_PARAMETER_SETS = [
    { name: "ML-KEM-512", family: "ML-KEM", oid: "2.16.840.1.101.3.4.4.1", noble: mlKem512 },
    { name: "ML-KEM-768", family: "ML-KEM", oid: "2.16.840.1.101.3.4.4.2", noble: mlKem768 },
    { name: "ML-KEM-1024", family: "ML-KEM", oid: "2.16.840.1.101.3.4.4.3", noble: mlKem1024 },
    { name: "ML-DSA-44", family: "ML-DSA", oid: "2.16.840.1.101.3.4.3.17", noble: mlDsa44 },
    { name: "ML-DSA-65", family: "ML-DSA", oid: "2.16.840.1.101.3.4.3.18", noble: mlDsa65 },
    { name: "ML-DSA-87", family: "ML-DSA", oid: "2.16.840.1.101.3.4.3.19", noble: mlDsa87 },
];

/**
 * Upper bound on the length of a key or a hex value as text. The largest supported value, an
 * ML-DSA-87 private key in hex with a separator after each byte, takes about 15,000 characters.
 */
const MAX_TEXT_LENGTH = 32768;

/**
 * Upper bound on the size of a DER structure. The largest supported key takes about 5 KB.
 */
const MAX_DER_BYTES = 16384;

/**
 * Upper bound on the size of a context string (FIPS 204, section 5.2).
 */
const MAX_CONTEXT_BYTES = 255;

/**
 * The encodings of a context string, for the `toggleValues` of the argument.
 */
export const CONTEXT_ENCODINGS = ["UTF8", "Latin1", "Hex"];

const PUBLIC_LABEL = "PUBLIC KEY";
const PRIVATE_LABEL = "PRIVATE KEY";

// ASN.1 tags
const INTEGER = 0x02;
const BIT_STRING = 0x03;
const OCTET_STRING = 0x04;
const OBJECT_IDENTIFIER = 0x06;
const SEQUENCE = 0x30;
const SEED = 0x80; // [0] IMPLICIT OCTET STRING
const ATTRIBUTES = 0xa0; // [0] IMPLICIT SET, in PKCS#8
const PUBLIC_KEY = 0x81; // [1] IMPLICIT BIT STRING, in PKCS#8

/**
 * Compares two byte arrays.
 *
 * @param {Uint8Array} a
 * @param {Uint8Array} b
 * @returns {boolean}
 */
function equalBytes(a, b) {
    return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

/**
 * Throws an error if a text is too long to be a supported key or hex value.
 *
 * @param {string} text
 * @param {string} name - What the value is, for the error message
 */
function checkTextLength(text, name) {
    if (text.length > MAX_TEXT_LENGTH)
        throw new OperationError(`${name} is too long: expected at most ${MAX_TEXT_LENGTH} characters, got ${text.length}.`);
}

/**
 * Finds a parameter set by its name, e.g. "ML-KEM-768".
 *
 * @param {string} name
 * @returns {Object}
 */
export function getParameterSet(name) {
    const params = PQC_PARAMETER_SETS.find(p => p.name === name);
    if (!params) throw new OperationError(`Unknown parameter set: ${name}`);
    return params;
}

/**
 * Parses a hex string strictly. Whitespace and colons between the digits are ignored.
 *
 * @param {string} text
 * @param {string} name - What the value is, for the error message
 * @returns {Uint8Array}
 */
export function parseHex(text, name) {
    checkTextLength(text, name);
    const hex = text.replace(/[\s:]/g, "");
    if (!hex.length) throw new OperationError(`${name} is empty.`);
    if (!/^[\da-f]+$/i.test(hex)) throw new OperationError(`${name} is not valid hex.`);
    if (hex.length % 2) throw new OperationError(`${name} is not valid hex: odd number of digits.`);
    return Uint8Array.from(fromHex(hex, "None"));
}

/**
 * Reads the context string of an ML-DSA signature.
 *
 * Does not use `Utils.convertToByteArray`: it does not report invalid hex, reads an unknown
 * encoding as Latin1 and reads Latin1 with other characters as UTF-8.
 *
 * @param {Object} arg - The value of a toggleString argument
 * @returns {Uint8Array}
 */
export function parseContext({ string, option }) {
    let context;
    switch (String(option).toLowerCase()) {
        case "utf8":
            context = Uint8Array.from(Utils.strToUtf8ByteArray(string));
            break;
        case "latin1": {
            const codes = Array.from(string, char => char.codePointAt(0));
            if (codes.some(code => code > 0xff))
                throw new OperationError("Context has a character that is not Latin1.");
            context = Uint8Array.from(codes);
            break;
        }
        case "hex":
            context = string.trim().length ? parseHex(string, "Context") : new Uint8Array(0);
            break;
        default:
            throw new OperationError(`Context encoding must be one of the following: ${CONTEXT_ENCODINGS.join(", ")}.`);
    }

    if (context.length > MAX_CONTEXT_BYTES)
        throw new OperationError(`Context is too long: expected at most ${MAX_CONTEXT_BYTES} bytes, got ${context.length}.`);
    return context;
}

/**
 * Throws an error if a key belongs to the wrong algorithm.
 *
 * @param {Object} params - The parameter set of the key
 * @param {string} family - The required algorithm, "ML-KEM" or "ML-DSA"
 */
function checkFamily(params, family) {
    if (params.family !== family)
        throw new OperationError(`Provided key is an ${params.name} key, not an ${family} key.`);
}

/**
 * Throws an error if a value does not have the length its parameter set requires.
 *
 * @param {Uint8Array} bytes
 * @param {Object} params
 * @param {string} type - A property of `lengths`
 * @param {string} name - What the value is, for the error message
 */
export function checkLength(bytes, params, type, name) {
    const expected = params.noble.lengths[type];
    if (bytes.length !== expected)
        throw new OperationError(`Invalid ${params.name} ${name}: expected ${expected} bytes, got ${bytes.length}.`);
}

/**
 * Checks the contents of a public key that has the right length.
 *
 * @param {Object} params
 * @param {Uint8Array} publicKey
 */
function checkPublicKey(params, publicKey) {
    // Every ML-DSA public key of the right length is well-formed
    if (params.family !== "ML-KEM") return;

    try {
        // Performs the modulus check of FIPS 203, section 7.2
        params.noble.prepare(publicKey);
    } catch (err) {
        throw new OperationError(`Invalid ${params.name} public key: a coefficient is out of range.`);
    }
}

/**
 * Checks the contents of an expanded private key that has the right length.
 *
 * @param {Object} params
 * @param {Uint8Array} secretKey
 */
function checkSecretKey(params, secretKey) {
    const { noble } = params;
    let valid;

    try {
        if (params.family === "ML-KEM") {
            // Performs the hash check of FIPS 203, section 7.3
            noble.decapsulate(new Uint8Array(noble.lengths.cipherText), secretKey);
            valid = true;
        } else {
            // The key contains a hash of the public key, after two 32-byte values. This checks that
            // it matches the public key derived from the private key, not that every part is intact.
            const hash = shake256(noble.getPublicKey(secretKey), { dkLen: 64 });
            valid = equalBytes(hash, secretKey.subarray(64, 128));
        }
    } catch (err) {
        valid = false;
    }

    if (!valid)
        throw new OperationError(`Invalid ${params.name} private key: the key is corrupt.`);
}

/**
 * Extracts the DER structure with the given label from a PEM text. Blocks with another label are
 * skipped, so a public and a private key can be in the same text.
 *
 * @param {string} text
 * @param {string} label
 * @returns {Uint8Array}
 */
function pemToDer(text, label) {
    const labels = Array.from(text.matchAll(/-----BEGIN ([A-Z\d ]+)-----/g), match => match[1]);

    if (!labels.includes(label)) {
        if (labels.includes("ENCRYPTED PRIVATE KEY"))
            throw new OperationError("Encrypted private keys are not supported.");
        if (labels.includes(PRIVATE_LABEL))
            throw new OperationError("Provided key is a private key, but a public key is required.");
        if (labels.includes(PUBLIC_LABEL))
            throw new OperationError("Provided key is a public key, but a private key is required.");
        throw new OperationError(`PEM header '-----BEGIN ${label}-----' not found.`);
    }
    if (labels.indexOf(label) !== labels.lastIndexOf(label))
        throw new OperationError(`The text contains more than one '-----BEGIN ${label}-----' block.`);

    const header = `-----BEGIN ${label}-----`,
        footer = `-----END ${label}-----`,
        start = text.indexOf(header) + header.length,
        end = text.indexOf(footer, start);
    if (end < 0) throw new OperationError(`PEM footer '${footer}' not found.`);

    const base64 = text.substring(start, end).replace(/\s/g, "");
    if (!base64.length) throw new OperationError("The PEM block is empty.");
    if (base64.length % 4 || !/^[A-Za-z\d+/]+={0,2}$/.test(base64))
        throw new OperationError("The PEM block is not valid Base64.");
    if (base64.length / 4 * 3 > MAX_DER_BYTES)
        throw new OperationError("The PEM block is too large for a supported key.");

    return Uint8Array.from(fromBase64(base64, "A-Za-z0-9+/=", "byteArray"));
}

/**
 * Splits DER bytes into the elements they consist of. Does not descend into the elements.
 *
 * @param {Uint8Array} bytes
 * @param {string} name - What the structure is, for the error message
 * @returns {Object[]} The `tag` and the `value` (Uint8Array) of each element
 */
function readDer(bytes, name) {
    const elements = [];
    let pos = 0;

    while (pos < bytes.length) {
        const tag = bytes[pos++];
        let length = bytes[pos++];
        if (length > 0x80 && length <= 0x83) {
            const end = pos + (length & 0x7f);
            length = 0;
            while (pos < end) length = (length << 8) | bytes[pos++];
        } else if (length >= 0x80) {
            // Indefinite, or far longer than any key
            length = NaN;
        }

        // Also false if the length is missing or NaN
        if (!(pos + length <= bytes.length))
            throw new OperationError(`Invalid ${name}: malformed ASN.1.`);
        elements.push({ tag, value: bytes.subarray(pos, pos + length) });
        pos += length;
    }

    return elements;
}

/**
 * Splits DER bytes that must be a single SEQUENCE into the elements of that SEQUENCE.
 *
 * @param {Uint8Array} bytes
 * @param {string} name - What the structure is, for the error message
 * @returns {Object[]} As `readDer`, or an empty array if the bytes are something else
 */
function readSequence(bytes, name) {
    const elements = readDer(bytes, name);
    return elements.length === 1 && elements[0].tag === SEQUENCE ? readDer(elements[0].value, name) : [];
}

/**
 * Decodes the value of an OBJECT IDENTIFIER.
 *
 * @param {Uint8Array} bytes
 * @returns {string} The dotted form
 */
function decodeOid(bytes) {
    // The last byte of an arc has its high bit clear, so the last byte of all must have that too
    let valid = bytes.length > 0 && bytes[bytes.length - 1] < 0x80;

    const arcs = [];
    let arc = 0;
    for (const byte of bytes) {
        // DER does not allow padding at the start of an arc
        if (arc === 0 && byte === 0x80) valid = false;
        arc = arc * 128 + (byte & 0x7f);
        if (byte & 0x80) continue;
        if (arcs.length) {
            arcs.push(arc);
        } else {
            // The first two arcs share a value
            const first = Math.min(Math.floor(arc / 40), 2);
            arcs.push(first, arc - first * 40);
        }
        arc = 0;
    }

    if (!valid) throw new OperationError("Invalid key: malformed algorithm OID.");
    return arcs.join(".");
}

/**
 * Encodes the value of an OBJECT IDENTIFIER.
 *
 * @param {string} oid - The dotted form
 * @returns {number[]}
 */
function encodeOid(oid) {
    const [first, second, ...arcs] = oid.split(".").map(Number);
    return [first * 40 + second, ...arcs].flatMap(arc => {
        const bytes = [arc & 0x7f];
        while ((arc >>>= 7) > 0) bytes.unshift(0x80 | (arc & 0x7f));
        return bytes;
    });
}

/**
 * Checks that a SEQUENCE consists of elements with exactly the given tags.
 *
 * @param {Object[]} elements
 * @param {number[]} tags
 * @returns {boolean}
 */
function hasTags(elements, tags) {
    return elements.length === tags.length && tags.every((tag, i) => elements[i].tag === tag);
}

/**
 * Checks that the elements of a SEQUENCE form a PKCS#8 structure (RFC 5958). The optional
 * attributes and public key are accepted, but their contents are not used.
 *
 * @param {Object[]} elements
 * @returns {boolean}
 */
function isPkcs8(elements) {
    const optional = elements.slice(3);
    if (optional[0]?.tag === ATTRIBUTES) optional.shift();

    // The version is 1 if the public key is present, and 0 otherwise
    const version = hasTags(optional, [PUBLIC_KEY]) ? 1 : 0;
    if (!version && optional.length) return false;

    return hasTags(elements.slice(0, 3), [INTEGER, SEQUENCE, OCTET_STRING]) &&
        equalBytes(elements[0].value, [version]);
}

/**
 * Finds the parameter set that an AlgorithmIdentifier names.
 *
 * @param {Uint8Array} bytes - The value of the AlgorithmIdentifier
 * @param {string} family
 * @returns {Object}
 */
function readAlgorithm(bytes, family) {
    const elements = readDer(bytes, "algorithm identifier");
    if (elements[0]?.tag !== OBJECT_IDENTIFIER)
        throw new OperationError("Invalid key: the algorithm identifier is missing.");

    const oid = decodeOid(elements[0].value);
    const params = PQC_PARAMETER_SETS.find(p => p.oid === oid);
    if (!params)
        throw new OperationError(`Provided key is not an ${family} key (algorithm OID ${oid}).`);
    checkFamily(params, family);
    if (elements.length !== 1)
        throw new OperationError(`Invalid ${params.name} key: the algorithm identifier must not have parameters.`);
    return params;
}

/**
 * Identifies the parameter set of a raw key by its length.
 *
 * @param {Uint8Array} key
 * @param {string} type - "publicKey" or "secretKey"
 * @param {string} family
 * @returns {Object}
 */
function identifyRawKey(key, type, family) {
    const isPublic = type === "publicKey",
        name = isPublic ? "public" : "private",
        otherName = isPublic ? "private" : "public",
        otherType = isPublic ? "secretKey" : "publicKey",
        byLength = lengthType => PQC_PARAMETER_SETS.find(p => p.noble.lengths[lengthType] === key.length);

    const params = byLength(type);
    if (params) {
        checkFamily(params, family);
        return params;
    }

    if (byLength(otherType))
        throw new OperationError(`Provided key is a ${otherName} key, but a ${name} key is required.`);

    const familySets = PQC_PARAMETER_SETS.filter(p => p.family === family);
    if (!isPublic && familySets[0].noble.lengths.seed === key.length)
        throw new OperationError(`Provided key is a seed, which does not identify the ${family} parameter set. Use a PEM key or the expanded private key.`);

    const lengths = familySets.map(p => p.noble.lengths[type]).join(", ");
    throw new OperationError(`Invalid ${family} ${name} key length: ${key.length} bytes. Expected one of: ${lengths}.`);
}

/**
 * Reads a public key, as PEM (SubjectPublicKeyInfo) or as the raw key in hex.
 *
 * @param {string} text
 * @param {string} family - "ML-KEM" or "ML-DSA"
 * @returns {Object} The parameter set `params` and the raw `publicKey` (Uint8Array)
 */
export function parsePublicKey(text, family) {
    checkTextLength(text, "Public key");
    if (!text.trim().length) throw new OperationError("Please enter a public key.");

    let params, publicKey;
    if (text.includes("-----")) {
        const elements = readSequence(pemToDer(text, PUBLIC_LABEL), "public key");
        if (!hasTags(elements, [SEQUENCE, BIT_STRING]))
            throw new OperationError("Invalid public key: not a SubjectPublicKeyInfo structure.");
        params = readAlgorithm(elements[0].value, family);

        // The first byte of a BIT STRING is the number of unused bits
        if (elements[1].value[0] !== 0)
            throw new OperationError("Invalid public key: malformed BIT STRING.");
        publicKey = elements[1].value.slice(1);
        checkLength(publicKey, params, "publicKey", "public key");
    } else {
        publicKey = parseHex(text, "Public key");
        params = identifyRawKey(publicKey, "publicKey", family);
    }

    checkPublicKey(params, publicKey);
    return { params, publicKey };
}

/**
 * Reads a private key, as PEM (PKCS#8) or as the raw expanded key in hex.
 *
 * The PEM form can hold the seed, the expanded key, or both.
 *
 * @param {string} text
 * @param {string} family - "ML-KEM" or "ML-DSA"
 * @returns {Object} The parameter set `params`, the expanded `secretKey` (Uint8Array) and the
 *     `seed` (Uint8Array, or null if the key does not include it)
 */
export function parsePrivateKey(text, family) {
    checkTextLength(text, "Private key");
    if (!text.trim().length) throw new OperationError("Please enter a private key.");

    if (!text.includes("-----")) {
        const secretKey = parseHex(text, "Private key");
        const params = identifyRawKey(secretKey, "secretKey", family);
        checkSecretKey(params, secretKey);
        return { params, secretKey, seed: null };
    }

    const elements = readSequence(pemToDer(text, PRIVATE_LABEL), "private key");
    if (!isPkcs8(elements))
        throw new OperationError("Invalid private key: not a PKCS#8 structure.");
    const params = readAlgorithm(elements[1].value, family);

    const name = `${params.name} private key`,
        inner = readDer(elements[2].value, name);
    if (inner.length !== 1) throw new OperationError(`Invalid ${name}: malformed ASN.1.`);

    let seed = null, secretKey = null;
    switch (inner[0].tag) {
        case SEED:
            seed = inner[0].value.slice();
            break;
        case OCTET_STRING:
            secretKey = inner[0].value.slice();
            break;
        case SEQUENCE: {
            const both = readDer(inner[0].value, name);
            if (!hasTags(both, [OCTET_STRING, OCTET_STRING]))
                throw new OperationError(`Invalid ${name}: expected a seed and an expanded key.`);
            seed = both[0].value.slice();
            secretKey = both[1].value.slice();
            break;
        }
        default:
            throw new OperationError(`Invalid ${name}: unknown key format.`);
    }

    if (secretKey) checkLength(secretKey, params, "secretKey", "private key");

    if (seed) {
        checkLength(seed, params, "seed", "seed");
        const expanded = params.noble.keygen(seed).secretKey;
        if (secretKey && !equalBytes(secretKey, expanded))
            throw new OperationError(`Invalid ${name}: the seed and the expanded key do not match.`);
        secretKey = expanded;
    } else {
        checkSecretKey(params, secretKey);
    }

    return { params, secretKey, seed };
}

/**
 * Encodes a DER element.
 *
 * @param {number} tag
 * @param {...(Uint8Array|number[])} parts - The parts of the value
 * @returns {number[]}
 */
function encodeDer(tag, ...parts) {
    const value = parts.flatMap(part => Array.from(part));
    const length = [];
    if (value.length < 0x80) {
        length.push(value.length);
    } else {
        for (let n = value.length; n > 0; n >>>= 8) length.unshift(n & 0xff);
        length.unshift(0x80 | length.length);
    }
    return [tag, ...length, ...value];
}

/**
 * Encodes the AlgorithmIdentifier of a parameter set.
 *
 * @param {Object} params
 * @returns {number[]}
 */
function encodeAlgorithm(params) {
    return encodeDer(SEQUENCE, encodeDer(OBJECT_IDENTIFIER, encodeOid(params.oid)));
}

/**
 * Wraps a DER structure in PEM armour.
 *
 * @param {number[]} der
 * @param {string} label
 * @returns {string}
 */
function derToPem(der, label) {
    const lines = toBase64(der).match(/.{1,64}/g).join("\n");
    return `-----BEGIN ${label}-----\n${lines}\n-----END ${label}-----\n`;
}

/**
 * Writes a public key as PEM (SubjectPublicKeyInfo).
 *
 * @param {Object} params - The parameter set
 * @param {Uint8Array} publicKey
 * @returns {string}
 */
export function toPublicPem(params, publicKey) {
    checkLength(publicKey, params, "publicKey", "public key");
    return derToPem(encodeDer(SEQUENCE,
        encodeAlgorithm(params),
        encodeDer(BIT_STRING, [0], publicKey)
    ), PUBLIC_LABEL);
}

/**
 * Writes a private key as PEM (PKCS#8) with both the seed and the expanded key, as OpenSSL does.
 *
 * @param {Object} params - The parameter set
 * @param {Uint8Array} seed
 * @param {Uint8Array} secretKey - The expanded key that belongs to the seed
 * @returns {string}
 */
export function toPrivatePem(params, seed, secretKey) {
    checkLength(seed, params, "seed", "seed");
    checkLength(secretKey, params, "secretKey", "private key");
    const both = encodeDer(SEQUENCE, encodeDer(OCTET_STRING, seed), encodeDer(OCTET_STRING, secretKey));
    return derToPem(encodeDer(SEQUENCE,
        encodeDer(INTEGER, [0]),
        encodeAlgorithm(params),
        encodeDer(OCTET_STRING, both)
    ), PRIVATE_LABEL);
}

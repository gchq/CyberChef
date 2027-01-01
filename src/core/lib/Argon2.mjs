/**
 * Argon2 wrapper using @noble/hashes in Node.js and argon2-browser in browsers.
 *
 * @author Jose Toledo [jtoledo3970@users.noreply.github.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import argon2 from "argon2-browser";
import { argon2dAsync, argon2iAsync, argon2idAsync } from "@noble/hashes/argon2.js";
import { bytesToHex, clean, copyBytes, utf8ToBytes } from "@noble/hashes/utils.js";

export const ArgonType = Object.freeze({
    Argon2d: 0,
    Argon2i: 1,
    Argon2id: 2
});

const NODE_HASH_FNS = Object.assign(Object.create(null), {
    [ArgonType.Argon2d]: argon2dAsync,
    [ArgonType.Argon2i]: argon2iAsync,
    [ArgonType.Argon2id]: argon2idAsync
});

const TYPE_NAMES = Object.assign(Object.create(null), {
    [ArgonType.Argon2d]: "argon2d",
    [ArgonType.Argon2i]: "argon2i",
    [ArgonType.Argon2id]: "argon2id"
});

const NAME_TO_TYPE = Object.assign(Object.create(null), {
    argon2d: ArgonType.Argon2d,
    argon2i: ArgonType.Argon2i,
    argon2id: ArgonType.Argon2id
});

const PHC_REGEX = /^\$(argon2(?:d|i|id))(?:\$v=(16|19))?\$m=([1-9][0-9]{0,9}),t=([1-9][0-9]{0,9}),p=([1-9][0-9]{0,7})\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/;

let nodeCryptoPromise;

/**
 * Lazily loads Node's built-in crypto module without bundling it in browser builds.
 *
 * @returns {Promise<Object>}
 */
function getNodeCrypto() {
    nodeCryptoPromise ??= import(/* webpackIgnore: true */ "node:crypto");
    return nodeCryptoPromise;
}

/**
 * Returns true when running under Node.js.
 *
 * @returns {boolean}
 */
function isNodeRuntime() {
    return Boolean(
        globalThis.process &&
        globalThis.process.versions &&
        globalThis.process.versions.node
    );
}

/**
 * Encodes bytes as unpadded standard Base64 (PHC string format).
 *
 * @param {Uint8Array} bytes
 * @returns {string}
 */
function toBase64Unpadded(bytes) {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
        .toString("base64")
        .replace(/=+$/, "");
}

/**
 * Strictly decodes an unpadded standard Base64 string into a new Uint8Array.
 *
 * @param {string} str
 * @returns {Uint8Array}
 */
function fromBase64Unpadded(str) {
    if (str.length % 4 === 1) {
        throw new Error("Invalid base64 encoding");
    }
    const bytes = new Uint8Array(Buffer.from(str, "base64"));
    if (toBase64Unpadded(bytes) !== str) {
        clean(bytes);
        throw new Error("Invalid base64 encoding");
    }
    return bytes;
}

/**
 * Parses an Argon2 PHC encoded hash string.
 *
 * @param {string} encoded
 * @returns {{type: number, version: number, m: number, t: number, p: number, salt: Uint8Array, hash: Uint8Array}}
 */
function parseEncodedHash(encoded) {
    if (typeof encoded !== "string") {
        throw new Error("Encoded hash must be a string");
    }

    const match = PHC_REGEX.exec(encoded);
    if (!match) {
        throw new Error("Invalid Argon2 encoded hash");
    }

    const [, typeName, versionStr, memStr, timeStr, parallelismStr, saltB64, hashB64] = match;
    const salt = fromBase64Unpadded(saltB64);
    let hash;
    try {
        hash = fromBase64Unpadded(hashB64);
    } catch (err) {
        clean(salt);
        throw err;
    }

    return {
        type: NAME_TO_TYPE[typeName],
        version: versionStr ? Number(versionStr) : 0x10,
        m: Number(memStr),
        t: Number(timeStr),
        p: Number(parallelismStr),
        salt,
        hash
    };
}

/**
 * Computes an Argon2 hash in Node.js using @noble/hashes/argon2.js.
 *
 * @param {Object} params
 * @returns {Promise<{hash: Uint8Array, hashHex: string, encoded: string}>}
 */
async function nodeHash(params) {
    const type = params.type ?? ArgonType.Argon2d;
    const hashFn = typeof type === "number" ? NODE_HASH_FNS[type] : undefined;
    if (!hashFn) {
        throw new Error("Unsupported Argon2 type");
    }

    const t = params.time ?? 1;
    const m = params.mem ?? 1024;
    const p = params.parallelism ?? 1;
    const dkLen = params.hashLen ?? 24;
    const saltBytes = typeof params.salt === "string" ?
        utf8ToBytes(params.salt) :
        copyBytes(params.salt);

    try {
        const hash = await hashFn(params.pass, saltBytes, { t, m, p, dkLen, version: 0x13 });
        const encoded = `$${TYPE_NAMES[type]}$v=19$m=${m},t=${t},p=${p}$${toBase64Unpadded(saltBytes)}$${toBase64Unpadded(hash)}`;
        return {
            hash,
            hashHex: bytesToHex(hash),
            encoded
        };
    } finally {
        clean(saltBytes);
    }
}

/**
 * Verifies a password against an encoded Argon2 hash in Node.js using @noble/hashes/argon2.js.
 *
 * @param {Object} params
 * @returns {Promise<void>}
 */
async function nodeVerify(params) {
    const parsed = parseEncodedHash(params.encoded);
    let actual;
    try {
        const hashFn = NODE_HASH_FNS[parsed.type];
        actual = await hashFn(params.pass, parsed.salt, {
            t: parsed.t,
            m: parsed.m,
            p: parsed.p,
            dkLen: parsed.hash.length,
            version: parsed.version
        });
        const { timingSafeEqual } = await getNodeCrypto();
        if (actual.byteLength !== parsed.hash.byteLength || !timingSafeEqual(actual, parsed.hash)) {
            throw new Error("The hash does not match");
        }
    } finally {
        clean(parsed.salt, parsed.hash);
        if (actual) {
            clean(actual);
        }
    }
}

/**
 * Computes an Argon2 hash.
 *
 * Uses @noble/hashes/argon2.js in Node.js to avoid argon2-browser's Emscripten
 * loader (which fails under Node's built-in fetch and hooks global process error
 * listeners), and argon2-browser in browsers.
 *
 * @param {Object} params - `{ pass, salt, time, mem, parallelism, hashLen, type }`
 * @returns {Promise<{hash: Uint8Array, hashHex: string, encoded: string}>}
 */
export function argon2Hash(params) {
    return isNodeRuntime() ? nodeHash(params) : argon2.hash(params);
}

/**
 * Verifies a password against an encoded Argon2 PHC hash string.
 *
 * @param {Object} params - `{ pass, encoded }`
 * @returns {Promise<void>}
 */
export function argon2Verify(params) {
    return isNodeRuntime() ? nodeVerify(params) : argon2.verify(params);
}

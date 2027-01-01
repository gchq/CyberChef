/**
 * Tests for the post-quantum key library.
 *
 * @author Leon Zandman [leon@wirwar.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import TestRegister from "../../../lib/TestRegister.mjs";
import {
    PQC_PARAMETER_SETS,
    getParameterSet,
    parseHex,
    parsePrivateKey,
    parsePublicKey,
    toPrivatePem,
    toPublicPem
} from "../../../../src/core/lib/PqcKeys.mjs";
import { toHexFast } from "../../../../src/core/lib/Hex.mjs";
import { toBase64 } from "../../../../src/core/lib/Base64.mjs";
import {
    ML_DSA_44_EXPANDED_PEM,
    ML_KEM_512_BOTH_PEM,
    ML_KEM_512_EXPANDED_PEM,
    ML_KEM_512_PUBLIC_PEM,
    PQC_OPENSSL_KEYS,
    RSA_1024_PUBLIC_PEM
} from "../../../samples/PKI.mjs";
import it from "../../assertionHandler.mjs";
import assert from "assert";
import crypto from "crypto";

const FAMILIES = ["ML-KEM", "ML-DSA"];

/**
 * @param {string} text
 * @returns {string}
 */
function sha256(text) {
    return crypto.createHash("sha256").update(text).digest("hex");
}

/**
 * @param {number} length
 * @returns {Uint8Array} The bytes 00 01 02 ...
 */
function testSeed(length) {
    return Uint8Array.from({ length }, (_, i) => i);
}

/**
 * Generates the key pair that the OpenSSL fixtures hold.
 *
 * @param {string} name
 * @returns {Object}
 */
function testKey(name) {
    const params = getParameterSet(name);
    const seed = testSeed(params.noble.lengths.seed);
    return { params, seed, ...params.noble.keygen(seed) };
}

/**
 * Encodes a DER element.
 *
 * @param {number} tag
 * @param {...(Uint8Array|number[])} parts
 * @returns {Buffer}
 */
function der(tag, ...parts) {
    const value = Buffer.concat(parts.map(part => Buffer.from(part)));
    const length = value.length < 0x80 ? [value.length] : [0x82, value.length >> 8, value.length & 0xff];
    return Buffer.concat([Buffer.from([tag, ...length]), value]);
}

/**
 * @param {Uint8Array} bytes
 * @param {string} label
 * @returns {string}
 */
function pem(bytes, label) {
    return `-----BEGIN ${label}-----\n${toBase64(bytes)}\n-----END ${label}-----`;
}

// The AlgorithmIdentifier of ML-KEM-512
const ML_KEM_512_ALGORITHM = Buffer.from("300b0609608648016503040401", "hex");

/**
 * Wraps the inner private key structure of ML-KEM-512 in PKCS#8.
 *
 * @param {Uint8Array} inner
 * @returns {string}
 */
function mlKem512Pkcs8(inner) {
    return pem(der(0x30, der(0x02, [0]), ML_KEM_512_ALGORITHM, der(0x04, inner)), "PRIVATE KEY");
}

/**
 * Wraps a BIT STRING value in an ML-KEM-512 SubjectPublicKeyInfo.
 *
 * @param {...(Uint8Array|number[])} parts
 * @returns {string}
 */
function mlKem512Spki(...parts) {
    return pem(der(0x30, ML_KEM_512_ALGORITHM, der(0x03, ...parts)), "PUBLIC KEY");
}

/**
 * Asserts that a function throws an OperationError with exactly the given message.
 *
 * @param {Function} run
 * @param {string} message
 */
function assertOperationError(run, message) {
    assert.throws(run, { type: "OperationError", message });
}

TestRegister.addApiTests([
    ...PQC_PARAMETER_SETS.flatMap(({ name, family }) => [
        it(`PqcKeys: ${name} - writes the same PEM as OpenSSL`, () => {
            const { params, seed, publicKey, secretKey } = testKey(name);
            assert.strictEqual(sha256(toPrivatePem(params, seed, secretKey)), PQC_OPENSSL_KEYS[name].both);
            assert.strictEqual(sha256(toPublicPem(params, publicKey)), PQC_OPENSSL_KEYS[name].public);
        }),

        it(`PqcKeys: ${name} - reads an OpenSSL seed-only private key`, () => {
            const expected = testKey(name);
            const key = parsePrivateKey(PQC_OPENSSL_KEYS[name].seedPem, family);
            assert.strictEqual(key.params.name, name);
            assert.deepStrictEqual(key.seed, expected.seed);
            assert.deepStrictEqual(key.secretKey, expected.secretKey);
        }),

        it(`PqcKeys: ${name} - PEM round trip`, () => {
            const { params, seed, publicKey, secretKey } = testKey(name);
            assert.deepStrictEqual(parsePublicKey(toPublicPem(params, publicKey), family), { params, publicKey });
            assert.deepStrictEqual(parsePrivateKey(toPrivatePem(params, seed, secretKey), family), { params, secretKey, seed });
        }),

        it(`PqcKeys: ${name} - reads raw hex keys`, () => {
            const { params, publicKey, secretKey } = testKey(name);
            assert.deepStrictEqual(parsePublicKey(toHexFast(publicKey), family), { params, publicKey });
            assert.deepStrictEqual(parsePrivateKey(toHexFast(secretKey), family), { params, secretKey, seed: null });
        }),

        it(`PqcKeys: ${name} - rejects a key of the other family`, () => {
            const other = FAMILIES.find(f => f !== family);
            const message = `Provided key is an ${name} key, not an ${other} key.`;
            const { params, seed, publicKey, secretKey } = testKey(name);
            assertOperationError(() => parsePublicKey(toPublicPem(params, publicKey), other), message);
            assertOperationError(() => parsePublicKey(toHexFast(publicKey), other), message);
            assertOperationError(() => parsePrivateKey(toPrivatePem(params, seed, secretKey), other), message);
            assertOperationError(() => parsePrivateKey(toHexFast(secretKey), other), message);
        }),

        it(`PqcKeys: ${name} - rejects a corrupt expanded private key`, () => {
            const { secretKey } = testKey(name);
            // Change the stored public key hash: at the end for ML-KEM, near the start for ML-DSA
            secretKey[family === "ML-KEM" ? secretKey.length - 33 : 64] ^= 1;
            assertOperationError(() => parsePrivateKey(toHexFast(secretKey), family),
                `Invalid ${name} private key: the key is corrupt.`);
        }),
    ]),

    // ===== The other OpenSSL private key forms =====
    it("PqcKeys: reads an OpenSSL ML-KEM expanded-only private key", () => {
        const { params, secretKey } = testKey("ML-KEM-512");
        assert.deepStrictEqual(parsePrivateKey(ML_KEM_512_EXPANDED_PEM, "ML-KEM"), { params, secretKey, seed: null });
    }),

    it("PqcKeys: reads an OpenSSL ML-DSA expanded-only private key", () => {
        const { params, secretKey } = testKey("ML-DSA-44");
        assert.deepStrictEqual(parsePrivateKey(ML_DSA_44_EXPANDED_PEM, "ML-DSA"), { params, secretKey, seed: null });
    }),

    it("PqcKeys: reads an OpenSSL private key with seed and expanded key", () => {
        const { params, seed, secretKey } = testKey("ML-KEM-512");
        assert.deepStrictEqual(parsePrivateKey(ML_KEM_512_BOTH_PEM, "ML-KEM"), { params, secretKey, seed });
    }),

    // ===== Accepted variations =====
    it("PqcKeys: finds each key in a text with a public and a private key", () => {
        const { publicKey, secretKey } = testKey("ML-KEM-512");
        for (const text of [ML_KEM_512_PUBLIC_PEM + ML_KEM_512_BOTH_PEM, ML_KEM_512_BOTH_PEM + ML_KEM_512_PUBLIC_PEM]) {
            assert.deepStrictEqual(parsePublicKey(text, "ML-KEM").publicKey, publicKey);
            assert.deepStrictEqual(parsePrivateKey(text, "ML-KEM").secretKey, secretKey);
        }
    }),

    it("PqcKeys: reads PEM with CRLF line endings", () => {
        const { publicKey } = testKey("ML-KEM-512");
        assert.deepStrictEqual(parsePublicKey(ML_KEM_512_PUBLIC_PEM.replace(/\n/g, "\r\n"), "ML-KEM").publicKey, publicKey);
    }),

    it("PqcKeys: reads hex in uppercase with colons and line breaks", () => {
        const { publicKey } = testKey("ML-KEM-512");
        const hex = toHexFast(publicKey).toUpperCase().match(/.{2}/g).join(":").replace(/(.{45})/g, "$1\n");
        assert.deepStrictEqual(parsePublicKey(hex, "ML-KEM").publicKey, publicKey);
    }),

    // ===== parseHex and getParameterSet =====
    it("PqcKeys: parseHex - valid and invalid input", () => {
        assert.deepStrictEqual(parseHex("00 fF:10\n", "Seed"), Uint8Array.from([0, 255, 16]));
        assertOperationError(() => parseHex(" ", "Seed"), "Seed is empty.");
        assertOperationError(() => parseHex("0g", "Seed"), "Seed is not valid hex.");
        assertOperationError(() => parseHex("0x00", "Seed"), "Seed is not valid hex.");
        assertOperationError(() => parseHex("000", "Seed"), "Seed is not valid hex: odd number of digits.");
        assertOperationError(() => parseHex("00".repeat(16385), "Seed"), "Seed is too long: expected at most 32768 characters, got 32770.");
    }),

    it("PqcKeys: getParameterSet - unknown name", () => {
        assertOperationError(() => getParameterSet("ML-KEM-1"), "Unknown parameter set: ML-KEM-1");
    }),

    // ===== Invalid keys =====
    it("PqcKeys: rejects empty input", () => {
        assertOperationError(() => parsePublicKey("", "ML-KEM"), "Please enter a public key.");
        assertOperationError(() => parsePrivateKey(" \n", "ML-KEM"), "Please enter a private key.");
    }),

    it("PqcKeys: rejects a key over the maximum length", () => {
        const pem = `-----BEGIN PUBLIC KEY-----\n${"A".repeat(32768)}\n-----END PUBLIC KEY-----`;
        assertOperationError(() => parsePublicKey(pem, "ML-KEM"), "Public key is too long: expected at most 32768 characters, got 32820.");
        assertOperationError(() => parsePrivateKey("00".repeat(16385), "ML-DSA"), "Private key is too long: expected at most 32768 characters, got 32770.");
    }),

    it("PqcKeys: rejects text that is not PEM or hex", () => {
        assertOperationError(() => parsePublicKey("hello", "ML-KEM"), "Public key is not valid hex.");
        assertOperationError(() => parsePrivateKey("hello", "ML-KEM"), "Private key is not valid hex.");
    }),

    it("PqcKeys: rejects malformed PEM", () => {
        const parse = text => () => parsePublicKey(text, "ML-KEM");
        const begin = "-----BEGIN PUBLIC KEY-----", end = "-----END PUBLIC KEY-----";
        assertOperationError(parse("-----BEGIN"), `PEM header '${begin}' not found.`);
        assertOperationError(parse(ML_KEM_512_PUBLIC_PEM.replace(end, "")), `PEM footer '${end}' not found.`);
        assertOperationError(parse(`${begin}\n${end}`), "The PEM block is empty.");
        assertOperationError(parse(`${begin}\nAAA\n${end}`), "The PEM block is not valid Base64.");
        assertOperationError(parse(`${begin}\nA*==\n${end}`), "The PEM block is not valid Base64.");
        assertOperationError(parse(`${begin}\n${"AAAA".repeat(6000)}\n${end}`), "The PEM block is too large for a supported key.");
    }),

    it("PqcKeys: rejects a text with several keys of the required kind", () => {
        assertOperationError(() => parsePublicKey(ML_KEM_512_PUBLIC_PEM + ML_KEM_512_PUBLIC_PEM, "ML-KEM"),
            "The text contains more than one '-----BEGIN PUBLIC KEY-----' block.");
        assertOperationError(() => parsePrivateKey(ML_KEM_512_BOTH_PEM + ML_KEM_512_EXPANDED_PEM, "ML-KEM"),
            "The text contains more than one '-----BEGIN PRIVATE KEY-----' block.");
    }),

    it("PqcKeys: rejects the wrong kind of PEM block", () => {
        assertOperationError(() => parsePrivateKey(ML_KEM_512_PUBLIC_PEM, "ML-KEM"),
            "Provided key is a public key, but a private key is required.");
        assertOperationError(() => parsePublicKey(ML_KEM_512_BOTH_PEM, "ML-KEM"),
            "Provided key is a private key, but a public key is required.");
        assertOperationError(() => parsePrivateKey(pem([0], "ENCRYPTED PRIVATE KEY"), "ML-KEM"),
            "Encrypted private keys are not supported.");
        assertOperationError(() => parsePublicKey(pem([0], "CERTIFICATE"), "ML-KEM"),
            "PEM header '-----BEGIN PUBLIC KEY-----' not found.");
    }),

    it("PqcKeys: rejects the wrong kind of raw key", () => {
        const { publicKey, secretKey } = testKey("ML-KEM-512");
        assertOperationError(() => parsePrivateKey(toHexFast(publicKey), "ML-KEM"),
            "Provided key is a public key, but a private key is required.");
        assertOperationError(() => parsePublicKey(toHexFast(secretKey), "ML-KEM"),
            "Provided key is a private key, but a public key is required.");
    }),

    it("PqcKeys: rejects an RSA key", () => {
        for (const family of FAMILIES)
            assertOperationError(() => parsePublicKey(RSA_1024_PUBLIC_PEM, family),
                `Provided key is not an ${family} key (algorithm OID 1.2.840.113549.1.1.1).`);
    }),

    it("PqcKeys: rejects a raw key of the wrong length", () => {
        assertOperationError(() => parsePublicKey("00", "ML-KEM"),
            "Invalid ML-KEM public key length: 1 bytes. Expected one of: 800, 1184, 1568.");
        assertOperationError(() => parsePrivateKey("00", "ML-DSA"),
            "Invalid ML-DSA private key length: 1 bytes. Expected one of: 2560, 4032, 4896.");
    }),

    it("PqcKeys: rejects a raw seed", () => {
        assertOperationError(() => parsePrivateKey("00".repeat(64), "ML-KEM"),
            "Provided key is a seed, which does not identify the ML-KEM parameter set. Use a PEM key or the expanded private key.");
        assertOperationError(() => parsePrivateKey("00".repeat(32), "ML-DSA"),
            "Provided key is a seed, which does not identify the ML-DSA parameter set. Use a PEM key or the expanded private key.");
    }),

    it("PqcKeys: rejects an ML-KEM public key with an out of range coefficient", () => {
        const publicKey = new Uint8Array(800).fill(0xff);
        const message = "Invalid ML-KEM-512 public key: a coefficient is out of range.";
        assertOperationError(() => parsePublicKey(toHexFast(publicKey), "ML-KEM"), message);
        assertOperationError(() => parsePublicKey(mlKem512Spki([0], publicKey), "ML-KEM"), message);
    }),

    it("PqcKeys: rejects an ML-DSA private key with an out of range coefficient", () => {
        const { secretKey } = testKey("ML-DSA-44");
        secretKey.fill(0xff, 128, 224);
        assertOperationError(() => parsePrivateKey(toHexFast(secretKey), "ML-DSA"),
            "Invalid ML-DSA-44 private key: the key is corrupt.");
    }),

    it("PqcKeys: rejects malformed public key ASN.1", () => {
        const { publicKey } = testKey("ML-KEM-512");
        const parse = text => () => parsePublicKey(text, "ML-KEM");
        const malformed = "Invalid public key: malformed ASN.1.";
        const notSpki = "Invalid public key: not a SubjectPublicKeyInfo structure.";
        assertOperationError(parse(pem([0x30], "PUBLIC KEY")), malformed);
        assertOperationError(parse(pem([0x30, 0x80, 0, 0], "PUBLIC KEY")), malformed);
        assertOperationError(parse(pem([0x30, 0x05, 0x02, 0x01, 0x00], "PUBLIC KEY")), malformed);
        assertOperationError(parse(pem([0x30, 0x00, 0x00], "PUBLIC KEY")), malformed);
        assertOperationError(parse(pem([0x30, 0x00], "PUBLIC KEY")), notSpki);
        assertOperationError(parse(pem([0x02, 0x01, 0x00], "PUBLIC KEY")), notSpki);
        assertOperationError(parse(pem(der(0x30, der(0x30), der(0x03, [0])), "PUBLIC KEY")),
            "Invalid key: the algorithm identifier is missing.");
        assertOperationError(parse(mlKem512Spki([1], publicKey)), "Invalid public key: malformed BIT STRING.");
        assertOperationError(parse(mlKem512Spki([0], publicKey, [0])),
            "Invalid ML-KEM-512 public key: expected 800 bytes, got 801.");
    }),

    it("PqcKeys: rejects a malformed algorithm OID", () => {
        const { seed, publicKey } = testKey("ML-KEM-512");
        const malformed = "Invalid key: malformed algorithm OID.";
        const oid = [...Buffer.from("608648016503040401", "hex")];
        // The last arc is not terminated, an arc has a padding byte, and no arcs at all
        for (const bad of [[...oid, 0x80], [...oid.slice(0, -1), 0x80, 0x01], []]) {
            const algorithm = der(0x30, der(0x06, bad));
            assertOperationError(() => parsePublicKey(pem(der(0x30, algorithm, der(0x03, [0], publicKey)), "PUBLIC KEY"), "ML-KEM"), malformed);
            assertOperationError(() => parsePrivateKey(pem(der(0x30, der(0x02, [0]), algorithm, der(0x04, der(0x80, seed))), "PRIVATE KEY"), "ML-KEM"), malformed);
        }
    }),

    it("PqcKeys: rejects extra elements in a public key", () => {
        const { publicKey } = testKey("ML-KEM-512");
        const spki = der(0x30, ML_KEM_512_ALGORITHM, der(0x03, [0], publicKey), der(0x05));
        assertOperationError(() => parsePublicKey(pem(spki, "PUBLIC KEY"), "ML-KEM"),
            "Invalid public key: not a SubjectPublicKeyInfo structure.");
    }),

    it("PqcKeys: rejects algorithm parameters", () => {
        const { seed, publicKey } = testKey("ML-KEM-512");
        const message = "Invalid ML-KEM-512 key: the algorithm identifier must not have parameters.";
        const algorithm = der(0x30, ML_KEM_512_ALGORITHM.subarray(2), der(0x05));
        assertOperationError(() => parsePublicKey(pem(der(0x30, algorithm, der(0x03, [0], publicKey)), "PUBLIC KEY"), "ML-KEM"), message);
        assertOperationError(() => parsePrivateKey(pem(der(0x30, der(0x02, [0]), algorithm, der(0x04, der(0x80, seed))), "PRIVATE KEY"), "ML-KEM"), message);
    }),

    it("PqcKeys: checks the version and the optional fields of PKCS#8", () => {
        const { params, seed, publicKey, secretKey } = testKey("ML-KEM-512");
        const parse = (version, ...optional) => parsePrivateKey(pem(der(0x30,
            der(0x02, version), ML_KEM_512_ALGORITHM, der(0x04, der(0x80, seed)), ...optional
        ), "PRIVATE KEY"), "ML-KEM");
        const attributes = der(0xa0), publicField = der(0x81, [0], publicKey);

        // Version 1 means that the public key is present
        for (const args of [[[0]], [[0], attributes], [[1], publicField], [[1], attributes, publicField]])
            assert.deepStrictEqual(parse(...args), { params, secretKey, seed });

        for (const args of [
            [[]], [[1]], [[2]], [[0, 0]], [[0], publicField], [[1], attributes], [[2], publicField],
            [[0], der(0x05)], [[0], attributes, attributes], [[1], publicField, attributes], [[1], publicField, der(0x05)]
        ])
            assertOperationError(() => parse(...args), "Invalid private key: not a PKCS#8 structure.");
    }),

    it("PqcKeys: rejects malformed private key ASN.1", () => {
        const { seed, secretKey } = testKey("ML-KEM-512");
        const parse = text => () => parsePrivateKey(text, "ML-KEM");
        assertOperationError(parse(pem([0x30, 0x03, 0x02, 0x01, 0x00], "PRIVATE KEY")),
            "Invalid private key: not a PKCS#8 structure.");
        assertOperationError(parse(mlKem512Pkcs8([])), "Invalid ML-KEM-512 private key: malformed ASN.1.");
        assertOperationError(parse(mlKem512Pkcs8(seed)), "Invalid ML-KEM-512 private key: malformed ASN.1.");
        assertOperationError(parse(mlKem512Pkcs8(der(0x02, [0]))), "Invalid ML-KEM-512 private key: unknown key format.");
        assertOperationError(parse(mlKem512Pkcs8(der(0x30, der(0x04, seed)))),
            "Invalid ML-KEM-512 private key: expected a seed and an expanded key.");
        assertOperationError(parse(mlKem512Pkcs8(der(0x80, seed.subarray(1)))),
            "Invalid ML-KEM-512 seed: expected 64 bytes, got 63.");
        assertOperationError(parse(mlKem512Pkcs8(der(0x04, secretKey.subarray(1)))),
            "Invalid ML-KEM-512 private key: expected 1632 bytes, got 1631.");
    }),

    it("PqcKeys: rejects a seed and an expanded key that do not match", () => {
        const { params, seed, secretKey } = testKey("ML-DSA-65");
        seed[0] ^= 1;
        assertOperationError(() => parsePrivateKey(toPrivatePem(params, seed, secretKey), "ML-DSA"),
            "Invalid ML-DSA-65 private key: the seed and the expanded key do not match.");
    }),

    it("PqcKeys: writing PEM rejects values of the wrong length", () => {
        const { params, seed, publicKey, secretKey } = testKey("ML-KEM-512");
        assertOperationError(() => toPublicPem(params, publicKey.subarray(1)),
            "Invalid ML-KEM-512 public key: expected 800 bytes, got 799.");
        assertOperationError(() => toPrivatePem(params, seed.subarray(1), secretKey),
            "Invalid ML-KEM-512 seed: expected 64 bytes, got 63.");
        assertOperationError(() => toPrivatePem(params, seed, secretKey.subarray(1)),
            "Invalid ML-KEM-512 private key: expected 1632 bytes, got 1631.");
    }),
]);

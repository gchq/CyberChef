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
import it from "../../assertionHandler.mjs";
import assert from "assert";
import crypto from "crypto";

/*
 * The fixtures were made with OpenSSL 4.1.1. ALG is the parameter set, SEED is the hex of the
 * bytes 00 01 02 ... (64 bytes for ML-KEM, 32 bytes for ML-DSA) and PROV is ml-kem or ml-dsa:
 *
 *   openssl genpkey -algorithm $ALG -pkeyopt hexseed:$SEED -out both.pem
 *   openssl pkey -in both.pem -provparam $PROV.output_formats=seed-only -out seed.pem
 *   openssl pkey -in both.pem -provparam $PROV.output_formats=priv-only -out expanded.pem
 *   openssl pkey -in both.pem -pubout -out public.pem
 *
 * `both` and `public` are the SHA-256 hashes of those files.
 */
const OPENSSL_KEYS = {
    "ML-KEM-512": {
        both: "9cfa48b5169b3f3050a5b8230e8f9d026874649057ba9bc4e229b5a12a4f097b",
        public: "2a310646da629154d87181d88b71b7540725ead136c05ce737c9101abe8a12cf",
        seedPem: `-----BEGIN PRIVATE KEY-----
MFQCAQAwCwYJYIZIAWUDBAQBBEKAQAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZ
GhscHR4fICEiIyQlJicoKSorLC0uLzAxMjM0NTY3ODk6Ozw9Pj8=
-----END PRIVATE KEY-----
`
    },
    "ML-KEM-768": {
        both: "4e8c07f6ea2f70f5c8f866be1f9aaf35bf148f0ff45ed79768dabea2a4c5ba99",
        public: "990d18361a0c4d15d3f1fab8580b979867b082f5572fdf554452f189e0ccda15",
        seedPem: `-----BEGIN PRIVATE KEY-----
MFQCAQAwCwYJYIZIAWUDBAQCBEKAQAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZ
GhscHR4fICEiIyQlJicoKSorLC0uLzAxMjM0NTY3ODk6Ozw9Pj8=
-----END PRIVATE KEY-----
`
    },
    "ML-KEM-1024": {
        both: "405ec1368fe36c5f8350557b20217eb1a5be3c283ee3d4cf670cbd7bc19a9a7a",
        public: "4f823a8b9011d508a099189660374a2940d028890aa870fdadf47ce67238db6a",
        seedPem: `-----BEGIN PRIVATE KEY-----
MFQCAQAwCwYJYIZIAWUDBAQDBEKAQAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZ
GhscHR4fICEiIyQlJicoKSorLC0uLzAxMjM0NTY3ODk6Ozw9Pj8=
-----END PRIVATE KEY-----
`
    },
    "ML-DSA-44": {
        both: "cc7c31b85621c07d78eafcab49df4ca8209469c4da3cbc1695ab801ac07709d4",
        public: "e8c997db43b377029f99957c26a9eb4ddf628bf88f95603b9f8a5cb56ffb57c0",
        seedPem: `-----BEGIN PRIVATE KEY-----
MDQCAQAwCwYJYIZIAWUDBAMRBCKAIAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZ
GhscHR4f
-----END PRIVATE KEY-----
`
    },
    "ML-DSA-65": {
        both: "ff89c392f89a5bfd452e22b1144e6e1b75906604ee71d51bfb56bdd2d2b272ec",
        public: "2362f97f1a94de086f16877e903d859157c6726f5e60f8e4d7309b21cbff2bb0",
        seedPem: `-----BEGIN PRIVATE KEY-----
MDQCAQAwCwYJYIZIAWUDBAMSBCKAIAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZ
GhscHR4f
-----END PRIVATE KEY-----
`
    },
    "ML-DSA-87": {
        both: "fd9a70388607943b6f1921f3545fe4d7aa8a55447e98da7e11496a099bebd053",
        public: "503f443502bea293ca6b67d0e0668dd87d047273621aa74a7eed89804bcae6b5",
        seedPem: `-----BEGIN PRIVATE KEY-----
MDQCAQAwCwYJYIZIAWUDBAMTBCKAIAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZ
GhscHR4f
-----END PRIVATE KEY-----
`
    },
};

const ML_KEM_512_EXPANDED_PEM = `-----BEGIN PRIVATE KEY-----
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
JCUmJygpKissLS4vMDEyMzQ1Njc4OTo7PD0+Pw==
-----END PRIVATE KEY-----
`;

const ML_KEM_512_BOTH_PEM = `-----BEGIN PRIVATE KEY-----
MIIGvgIBADALBglghkgBZQMEBAEEggaqMIIGpgRAAAECAwQFBgcICQoLDA0ODxAR
EhMUFRYXGBkaGxwdHh8gISIjJCUmJygpKissLS4vMDEyMzQ1Njc4OTo7PD0+PwSC
BmBwVU/UNjRPJ4Wxs7G6wYS2Z5ADM2wm8Vp96HjEglxr4D88SkgPdbdIaq0x06AF
GGI/0gerUo3WJyFJWDWuAGLDZ7dKcbrxCq0OiikCB2vjE0i+sVzMCVfN67Sv8iZ1
a7xgG2Voq3hKy66zRwLw+GomICEYsisj+DVYd2x5wU26mDN5yAPg3MMWChF1cDDm
nGkZeY2B62mKmkSDqZ5aXLLDHJpmF5nzzInHkHBuoEFikEXUKoOu2Ihg45TGkYfi
EF0ozBTsOTWS1n3QCqQ/6LTq5EFAAoZrXHE8ao19Fs94uBnW8S6eWnQjOQjwsV48
S6gynFzdpVyEko46qAY+WqlnZAP5FzWxEBDH9ZMJE2TchkRbyASECpohckISRp+K
ewzgrGmOuGytOaf0gk2aUWOqwh7mgIsFPIo/rLC2dEtSYrvLJqQ/ZkyHMrZM/HrP
CZYF9Bx5YGCXasQzgz/gA0P7GCgwCkJHQRFuS0W7J26oESmg20xuYLzmERAejGJU
dJJeAiJnkwij53CNGXKntCPrIyhRw20u1T0+07t1AGNwYaXcIpL6HEZsBzVGgzKL
7Cwe0stcmbeOyglpA4z3w03RGHJOMcrghiBrNDArUg9dF3re1bPM4CrM6AjqJrzA
cmJf25PxdFil/B1No5Q4Ch9X6cxmEJQ4oHXw0oE/zEoZnMdts4I/JwsAYVlBkpQE
EaN/+6+uLBUBZc7Fxr9zxZX7ks0VMSYH2gcHeGUr2ZRLxIvH0aU0M4utC61mVsXV
As54UKsVhyRO61j0OateCFdKcYyKrD13x5i7oVQnM75zRI8j+3DA5TU6J8iDIsUh
hJOvuzgIZDTW1gpWuoh91JjDqyaghwmTgVqmpAl18hityhWC1k/8hlL7s6mm+8ME
+RlF+kqu8oeP1xXfcBE9I3n0SIb4Esg/8rcZpp4ex0rksVrM067VpTznansJgkcW
M7lzy0ChoAFdCkJPoRpHnAIwF0NtKikA6ZPrWgoGdADH9KrfIB/E+jEmSmO66VzI
1lw5lYFeWX0QQ1XPKapTM8kyUYadW82+SHEk9gK4tqZsFsR2Fkitdlz12ABrUV6Q
Wn8KwHawxi76MoFT58pXAWmfEwXx5rxvkLDkm2k1ErbOmSqLgBbd/BpmLH4/lhnL
2GnddxrzCJbM1ZGKxst3Rmxed5mW1n/5qryXUD8se34tAA2GRQ+xgHykyr2kZYJa
MceJobekkas4cnZdMg0LcZIPohPJQJNBa4O4Ek5p9l5iy1AA3MN6qaD/9zlwxHcv
NX0kGJym9TBVaMDiN2o3YqaMYF5WPF0glXLg/HUyyilHKVNVZ7X8QTxeh5LSRkU2
zICPmK3XRmTxQVZvkBapClQYKamKBGTOQai7RMLU+jwsIJRgco7xShp8TJuY0SID
tMw1KRYKmrLXg49/9rU64FqjGn1ka3r6bEWTJSajw3VWGb6ZTCEcKjHAWzRHg2yy
FQvhgp2uawTFU1z/VG45K6eXQRcg+ST0kKWsVJXyE1bVULeCpkwWiLa2VbzHhCGX
pDTC9lY7W38Jp4vMSIIyeDVh0W9MurZ1VAAFB4FXDGZgS4F60SUilHNuiwGGGkta
dFGbi2/lFImlByOS5YdibHE3dlddM4BqHI4nMq+XwmgPUWZjMcTri7wEMcT5aDLa
8bPEVSj7oVP2x4scGYcClHzNM3cnpG+1O6Ed5ctBkTRoWVFstq1yQA888gmyNq7z
WlgKyH6z4w+v1mlzyop90mda9B96F7YUM80a+A93CIafZlSISXmAsawQoM3LY2oA
7YaBs15CkSTKgDUHJbhfg6Xqw6SjzBYAkD5lKTVgubM25a8NUp2sGgSBGTAst6m8
wRC5SFG/AhF/GZ3EhahSt0c/CbgxpoMdW1TAt5DSJc9ruS2UYqJs2zPdpRI8eq8O
JqC4NlXuoovzqAdHJQGP1rrktgHPYbqrcaej01GXo0PnS0onLBJdVAiWQm2Ft5WN
Ozimuph+w3Ilx7RM2xLd5FObSrCCNjaD8Ev3oJzFxB3+gwobFi4LMkM0Ni8IShRG
dyM0S63QAPjYxTfEj5mPBTB869Ht4LgcO8WaBlobbWOybILxAf9kgGOzduK7bFt0
VfZVpQwv6treFQ76Dg5vNlrqICEiIyQlJicoKSorLC0uLzAxMjM0NTY3ODk6Ozw9
Pj8=
-----END PRIVATE KEY-----
`;

const ML_KEM_512_PUBLIC_PEM = `-----BEGIN PUBLIC KEY-----
MIIDMjALBglghkgBZQMEBAEDggMhADmVgV5ZfRBDVc8pqlMzyTJRhp1bzb5IcST2
Ari2pmwWxHYWSK12XPXYAGtRXpBafwrAdrDGLvoygVPnylcBaZ8TBfHmvG+QsOSb
aTUSts6ZKouAFt38GmYsfj+WGcvYad13GvMIlszVkYrGy3dGbF53mZbWf/mqvJdQ
Pyx7fi0ADYZFD7GAfKTKvaRlgloxx4mht6SRqzhydl0yDQtxkg+iE8lAk0Frg7gS
Tmn2XmLLUADcw3qpoP/3OXDEdy81fSQYnKb1MFVowOI3ajdipoxgXlY8XSCVcuD8
dTLKKUcpU1VntfxBPF6HktJGRTbMgI+YrddGZPFBVm+QFqkKVBgpqYoEZM5BqLtE
wtT6PCwglGByjvFKGnxMm5jRIgO0zDUpFgqasteDj3/2tTrgWqMafWRrevpsRZMl
JqPDdVYZvplMIRwqMcBbNEeDbLIVC+GCna5rBMVTXP9Ubjkrp5dBFyD5JPSQpaxU
lfITVtVQt4KmTBaItrZVvMeEIZekNML2Vjtbfwmni8xIgjJ4NWHRb0y6tnVUAAUH
gVcMZmBLgXrRJSKUc26LAYYaS1p0UZuLb+UUiaUHI5Llh2JscTd2V10zgGocjicy
r5fCaA9RZmMxxOuLvAQxxPloMtrxs8RVKPuhU/bHixwZhwKUfM0zdyekb7U7oR3l
y0GRNGhZUWy2rXJADzzyCbI2rvNaWArIfrPjD6/WaXPKin3SZ1r0H3oXthQzzRr4
D3cIhp9mVIhJeYCxrBCgzctjagDthoGzXkKRJMqANQcluF+DperDpKPMFgCQPmUp
NWC5szblrw1SnawaBIEZMCy3qbzBELlIUb8CEX8ZncSFqFK3Rz8JuDGmgx1bVMC3
kNIlz2u5LZRiomzbM92lEjx6rw4moLg2Ve6ii/OoB0clAY/WuuS2Ac9huqtxp6PT
UZejQ+dLSicsEl1UCJZCbYW3lY07OKa6mH7DciXHtEzbEt3kU5tKsII2NoPwS/eg
nMXEHf6DChsWLgsyQzQ2LwhKFEZ3IzRLrdAA+NjFN8SPmY8FMHzr0e3guBw7xZoG
WhttY7Js
-----END PUBLIC KEY-----
`;

const ML_DSA_44_EXPANDED_PEM = `-----BEGIN PRIVATE KEY-----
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
-----END PRIVATE KEY-----
`;

// openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:1024 | openssl pkey -pubout
const RSA_PUBLIC_PEM = `-----BEGIN PUBLIC KEY-----
MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDR4gS9+79X1sdM9HZEK+ZO5YYB
kzfyKYsJelgA0+2kXKC0iW8oO/FqTixVviK4z+7IreH+O2hTVwDkYNgLBZpD/PEj
ZYIH+25CsKAV9GiF0tv2gIR5mG0aEsVQiJJ0dgdZzEjG8jIkhwDdi0R9kr26MC87
XAyTRQ2MMp4cXhCXTwIDAQAB
-----END PUBLIC KEY-----
`;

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
            assert.strictEqual(sha256(toPrivatePem(params, seed, secretKey)), OPENSSL_KEYS[name].both);
            assert.strictEqual(sha256(toPublicPem(params, publicKey)), OPENSSL_KEYS[name].public);
        }),

        it(`PqcKeys: ${name} - reads an OpenSSL seed-only private key`, () => {
            const expected = testKey(name);
            const key = parsePrivateKey(OPENSSL_KEYS[name].seedPem, family);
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
            assertOperationError(() => parsePublicKey(RSA_PUBLIC_PEM, family),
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

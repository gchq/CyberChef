/**
 * ML-DSA tests.
 *
 * @author Leon Zandman [leon@wirwar.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";
import {
    ML_DSA_ACVP,
    ML_DSA_MESSAGE,
    ML_DSA_OPENSSL,
    ML_DSA_OPENSSL_EMPTY_MESSAGE_HASH,
    ML_DSA_OPENSSL_SEED,
    PQC_OPENSSL_KEYS,
    RSA_1024_PUBLIC_PEM
} from "../../samples/PKI.mjs";

const PARAMETER_SETS = ["ML-DSA-44", "ML-DSA-65", "ML-DSA-87"];

const SHA256 = { op: "SHA2", args: ["256", 64, 160] };

const NO_CONTEXT = { option: "UTF8", string: "" };
const CONTEXT = { option: "UTF8", string: "CyberChef" };
const LONGEST_CONTEXT = { option: "UTF8", string: "a".repeat(255) };

const KEY_44 = ML_DSA_OPENSSL["ML-DSA-44"];
const PRIVATE_KEY_44 = PQC_OPENSSL_KEYS["ML-DSA-44"].seedPem;

/**
 * Flips the lowest bit of the first byte of a hex string.
 *
 * @param {string} hex
 * @returns {string}
 */
function modify(hex) {
    return (parseInt(hex.slice(0, 2), 16) ^ 1).toString(16).padStart(2, "0") + hex.slice(2);
}

/**
 * Makes a test for a single operation. An error is the output of the recipe.
 *
 * @param {string} op
 * @param {string} name
 * @param {string} input
 * @param {Array} args
 * @param {string} expectedOutput
 * @returns {Object}
 */
function opTest(op, name, input, args, expectedOutput) {
    return {
        name: `${op}: ${name}`,
        input,
        expectedOutput,
        recipeConfig: [{ op, args }]
    };
}

const generateTest = (name, args, output) => opTest("Generate ML-DSA Key Pair", name, "", args, output);
const signTest = (name, args, output) => opTest("ML-DSA Sign", name, ML_DSA_MESSAGE, args, output);
const verifyTest = (name, input, args, output) => opTest("ML-DSA Verify", name, input, args, output);

/**
 * Makes a test that generates a random key pair, signs a message with the private key and verifies
 * the signature with the public key.
 *
 * @param {string} parameterSet
 * @param {string} format
 * @returns {Object}
 */
function roundTripTest(parameterSet, format) {
    const isHex = format === "Hex";
    // In PEM format, both operations get the whole output of Generate ML-DSA Key Pair
    const [keys, publicKey, privateKey, signature] = isHex ?
        ["Public key: (.*)\\nPrivate key: (.*)", "$R0", "$R1", "$R2"] :
        ["([\\s\\S]*)", "$R0", "$R0", "$R1"];
    const setMessage = { op: "Find / Replace", args: [{ option: "Regex", string: "^[\\s\\S]+$" }, ML_DSA_MESSAGE, false, false, false, false] };
    return {
        name: `ML-DSA round trip: ${parameterSet}, ${format}`,
        input: "",
        expectedOutput: "Verified OK",
        recipeConfig: [
            { op: "Generate ML-DSA Key Pair", args: [parameterSet, format, ""] },
            { op: "Register", args: [keys, false, false, false] },
            setMessage,
            { op: "ML-DSA Sign", args: [privateKey, CONTEXT, false] },
            { op: "Register", args: ["(.*)", false, false, false] },
            setMessage,
            { op: "ML-DSA Verify", args: [publicKey, signature, CONTEXT] }
        ]
    };
}

TestRegister.addTests([
    // ===== Known answers =====
    ...PARAMETER_SETS.flatMap(parameterSet => {
        const acvp = ML_DSA_ACVP[parameterSet],
            openssl = ML_DSA_OPENSSL[parameterSet];
        return [
            {
                name: `Generate ML-DSA Key Pair: ${parameterSet}, ML_DSA_ACVP vector`,
                input: "",
                expectedOutput: acvp.keysHash,
                recipeConfig: [{ op: "Generate ML-DSA Key Pair", args: [parameterSet, "Hex", acvp.seed] }, SHA256]
            },
            {
                name: `Generate ML-DSA Key Pair: ${parameterSet}, same PEM as OpenSSL`,
                input: "This input is ignored",
                expectedOutput: openssl.pemHash,
                recipeConfig: [{ op: "Generate ML-DSA Key Pair", args: [parameterSet, "PEM", ML_DSA_OPENSSL_SEED] }, SHA256]
            },
            {
                name: `ML-DSA Sign: ${parameterSet}, ML_DSA_ACVP vector`,
                input: acvp.message,
                expectedOutput: acvp.signatureHash,
                recipeConfig: [
                    { op: "From Hex", args: ["None"] },
                    { op: "ML-DSA Sign", args: [acvp.privateKey, { option: "Hex", string: acvp.context }, true] },
                    SHA256
                ]
            },
            signTest(`${parameterSet}, same signature as OpenSSL`, [PQC_OPENSSL_KEYS[parameterSet].seedPem, CONTEXT, true], openssl.signature),
            verifyTest(`${parameterSet}, OpenSSL signature`, ML_DSA_MESSAGE, [openssl.publicKey, openssl.signature, CONTEXT], "Verified OK"),
            verifyTest(`${parameterSet}, modified message`, ML_DSA_MESSAGE + " ", [openssl.publicKey, openssl.signature, CONTEXT], "Verification Failure"),
            verifyTest(`${parameterSet}, modified signature`, ML_DSA_MESSAGE, [openssl.publicKey, modify(openssl.signature), CONTEXT], "Verification Failure"),
            roundTripTest(parameterSet, "PEM"),
            roundTripTest(parameterSet, "Hex"),
        ];
    }),
    {
        name: "ML-DSA Sign: empty message",
        input: "",
        expectedOutput: ML_DSA_OPENSSL_EMPTY_MESSAGE_HASH,
        recipeConfig: [{ op: "ML-DSA Sign", args: [PRIVATE_KEY_44, NO_CONTEXT, true] }, SHA256]
    },
    {
        name: "ML-DSA Sign: not deterministic by default",
        input: ML_DSA_MESSAGE,
        expectedMatch: new RegExp(`^(?!${KEY_44.signature}$)[\\da-f]{4840}$`),
        recipeConfig: [{ op: "ML-DSA Sign", args: [PRIVATE_KEY_44, CONTEXT] }]
    },

    // ===== Context =====
    signTest("context in hex", [PRIVATE_KEY_44, { option: "Hex", string: "43 79 62 65 72 43 68 65 66" }, true], KEY_44.signature),
    signTest("context in Latin1", [PRIVATE_KEY_44, { option: "Latin1", string: "CyberChef" }, true], KEY_44.signature),
    signTest("context of 256 bytes", [PRIVATE_KEY_44, { option: "UTF8", string: "a".repeat(256) }, false],
        "Context is too long: expected at most 255 bytes, got 256."),
    signTest("context of fewer than 256 characters but more than 255 bytes", [PRIVATE_KEY_44, { option: "UTF8", string: "é".repeat(128) }, false],
        "Context is too long: expected at most 255 bytes, got 256."),
    signTest("context is not hex", [PRIVATE_KEY_44, { option: "Hex", string: "context" }, false],
        "Context is not valid hex."),
    signTest("context in Latin1 with a character that is not Latin1", [PRIVATE_KEY_44, { option: "Latin1", string: "CyberChef ✓" }, false],
        "Context has a character that is not Latin1."),
    signTest("context in an encoding that is not offered", [PRIVATE_KEY_44, { option: "Base64", string: "Q3liZXJDaGVm" }, false],
        "Context encoding must be one of the following: UTF8, Latin1, Hex."),
    signTest("empty context in an unknown encoding", [PRIVATE_KEY_44, { option: "Other", string: "" }, false],
        "Context encoding must be one of the following: UTF8, Latin1, Hex."),
    signTest("context over the maximum length of the argument", [PRIVATE_KEY_44, { option: "UTF8", string: "a".repeat(1025) }, false],
        "Context length cannot exceed 1024."),
    {
        name: "ML-DSA round trip: context of 255 bytes",
        input: ML_DSA_MESSAGE,
        expectedOutput: "Verified OK",
        recipeConfig: [
            { op: "ML-DSA Sign", args: [PRIVATE_KEY_44, LONGEST_CONTEXT, false] },
            { op: "Register", args: ["(.*)", false, false, false] },
            { op: "Find / Replace", args: [{ option: "Regex", string: "^[\\s\\S]+$" }, ML_DSA_MESSAGE, false, false, false, false] },
            { op: "ML-DSA Verify", args: [KEY_44.publicKey, "$R0", LONGEST_CONTEXT] }
        ]
    },
    {
        name: "ML-DSA Sign: Latin1 context is one byte per character",
        input: ML_DSA_MESSAGE,
        expectedOutput: "Verified OK",
        recipeConfig: [
            { op: "ML-DSA Sign", args: [PRIVATE_KEY_44, { option: "Latin1", string: "é" }, true] },
            { op: "Register", args: ["(.*)", false, false, false] },
            { op: "Find / Replace", args: [{ option: "Regex", string: "^[\\s\\S]+$" }, ML_DSA_MESSAGE, false, false, false, false] },
            { op: "ML-DSA Verify", args: [KEY_44.publicKey, "$R0", { option: "Hex", string: "e9" }] }
        ]
    },
    verifyTest("context in an encoding that is not offered", ML_DSA_MESSAGE, [KEY_44.publicKey, KEY_44.signature, { option: "Base64", string: "Q3liZXJDaGVm" }],
        "Context encoding must be one of the following: UTF8, Latin1, Hex."),
    verifyTest("context in hex", ML_DSA_MESSAGE, [KEY_44.publicKey, KEY_44.signature, { option: "Hex", string: "437962657243686566" }], "Verified OK"),
    verifyTest("other context", ML_DSA_MESSAGE, [KEY_44.publicKey, KEY_44.signature, { option: "UTF8", string: "cyberchef" }], "Verification Failure"),
    verifyTest("missing context", ML_DSA_MESSAGE, [KEY_44.publicKey, KEY_44.signature, NO_CONTEXT], "Verification Failure"),
    verifyTest("context of 256 bytes", ML_DSA_MESSAGE, [KEY_44.publicKey, KEY_44.signature, { option: "Hex", string: "00".repeat(256) }],
        "Context is too long: expected at most 255 bytes, got 256."),
    verifyTest("context over the maximum length of the argument", ML_DSA_MESSAGE, [KEY_44.publicKey, KEY_44.signature, { option: "UTF8", string: "a".repeat(1025) }],
        "Context length cannot exceed 1024."),

    // ===== Invalid input: Generate ML-DSA Key Pair =====
    generateTest("unknown parameter set", ["ML-DSA-45", "PEM", ""],
        "Parameter set must be one of the following: ML-DSA-44, ML-DSA-65, ML-DSA-87."),
    generateTest("ML-KEM parameter set", ["ML-KEM-512", "PEM", ""],
        "Parameter set must be one of the following: ML-DSA-44, ML-DSA-65, ML-DSA-87."),
    generateTest("seed is not hex", ["ML-DSA-65", "PEM", "seed"],
        "Seed is not valid hex."),
    generateTest("seed too short", ["ML-DSA-65", "PEM", ML_DSA_OPENSSL_SEED.slice(2)],
        "Invalid ML-DSA-65 seed: expected 32 bytes, got 31."),
    generateTest("seed too long", ["ML-DSA-87", "Hex", ML_DSA_OPENSSL_SEED + "20"],
        "Invalid ML-DSA-87 seed: expected 32 bytes, got 33."),
    generateTest("seed over the maximum length of the argument", ["ML-DSA-65", "PEM", "00".repeat(129)],
        "Seed length cannot exceed 256."),

    // ===== Invalid input: ML-DSA Sign =====
    signTest("no private key", ["", NO_CONTEXT, false],
        "Private key cannot be empty."),
    signTest("private key over the maximum length of the argument", ["00".repeat(16385), NO_CONTEXT, false],
        "Private key length cannot exceed 32768."),
    signTest("blank private key", [" \n", NO_CONTEXT, false],
        "Please enter a private key."),
    signTest("private key is not a key", ["hello", NO_CONTEXT, false],
        "Private key is not valid hex."),
    signTest("bad PEM", ["-----BEGIN PRIVATE KEY-----\nAAA\n-----END PRIVATE KEY-----", NO_CONTEXT, false],
        "The PEM block is not valid Base64."),
    signTest("public key", [KEY_44.publicKey, NO_CONTEXT, false],
        "Provided key is a public key, but a private key is required."),
    signTest("ML-KEM key", [PQC_OPENSSL_KEYS["ML-KEM-512"].seedPem, NO_CONTEXT, false],
        "Provided key is an ML-KEM-512 key, not an ML-DSA key."),
    signTest("raw seed", [ML_DSA_OPENSSL_SEED, NO_CONTEXT, false],
        "Provided key is a seed, which does not identify the ML-DSA parameter set. Use a PEM key or the expanded private key."),
    signTest("private key of the wrong length", [ML_DSA_ACVP["ML-DSA-44"].privateKey.slice(2), NO_CONTEXT, false],
        "Invalid ML-DSA private key length: 2559 bytes. Expected one of: 2560, 4032, 4896."),
    signTest("corrupt private key", [modify(ML_DSA_ACVP["ML-DSA-44"].privateKey), NO_CONTEXT, false],
        "Invalid ML-DSA-44 private key: the key is corrupt."),
    // A change to this byte passes the checks of the key, but the signature does not verify
    signTest("corrupt private key that gives an invalid signature",
        [ML_DSA_ACVP["ML-DSA-44"].privateKey.slice(0, -10) + modify(ML_DSA_ACVP["ML-DSA-44"].privateKey.slice(-10)), NO_CONTEXT, true],
        "Invalid ML-DSA-44 private key: the key is corrupt."),

    // ===== Invalid input: ML-DSA Verify =====
    verifyTest("no public key", ML_DSA_MESSAGE, ["", KEY_44.signature, CONTEXT],
        "Public key cannot be empty."),
    verifyTest("public key over the maximum length of the argument", ML_DSA_MESSAGE, ["00".repeat(16385), KEY_44.signature, CONTEXT],
        "Public key length cannot exceed 32768."),
    verifyTest("private key", ML_DSA_MESSAGE, [PRIVATE_KEY_44, KEY_44.signature, CONTEXT],
        "Provided key is a private key, but a public key is required."),
    verifyTest("RSA key", ML_DSA_MESSAGE, [RSA_1024_PUBLIC_PEM, KEY_44.signature, CONTEXT],
        "Provided key is not an ML-DSA key (algorithm OID 1.2.840.113549.1.1.1)."),
    verifyTest("ML-KEM key", ML_DSA_MESSAGE, ["00".repeat(800), KEY_44.signature, CONTEXT],
        "Provided key is an ML-KEM-512 key, not an ML-DSA key."),
    verifyTest("public key of the wrong length", ML_DSA_MESSAGE, ["00".repeat(1311), KEY_44.signature, CONTEXT],
        "Invalid ML-DSA public key length: 1311 bytes. Expected one of: 1312, 1952, 2592."),
    verifyTest("other public key", ML_DSA_MESSAGE, ["00".repeat(1312), KEY_44.signature, CONTEXT],
        "Verification Failure"),
    verifyTest("no signature", ML_DSA_MESSAGE, [KEY_44.publicKey, "", CONTEXT],
        "Signature cannot be empty."),
    verifyTest("signature over the maximum length of the argument", ML_DSA_MESSAGE, [KEY_44.publicKey, "00".repeat(16385), CONTEXT],
        "Signature length cannot exceed 32768."),
    verifyTest("signature is not hex", ML_DSA_MESSAGE, [KEY_44.publicKey, "signature", CONTEXT],
        "Signature is not valid hex."),
    verifyTest("truncated signature", ML_DSA_MESSAGE, [KEY_44.publicKey, KEY_44.signature.slice(2), CONTEXT],
        "Invalid ML-DSA-44 signature: expected 2420 bytes, got 2419."),
    verifyTest("signature with a malformed hint", ML_DSA_MESSAGE, [KEY_44.publicKey, KEY_44.signature.slice(0, -2) + "ff", CONTEXT],
        "Verification Failure"),
    verifyTest("signature of another parameter set", ML_DSA_MESSAGE, [ML_DSA_OPENSSL["ML-DSA-65"].publicKey, KEY_44.signature, CONTEXT],
        "Invalid ML-DSA-65 signature: expected 3309 bytes, got 2420."),
]);

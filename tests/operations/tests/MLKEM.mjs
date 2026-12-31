/**
 * ML-KEM tests.
 *
 * @author Leon Zandman [leon@wirwar.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";
import {
    ML_KEM_ACVP,
    ML_KEM_OPENSSL,
    ML_KEM_OPENSSL_SEED,
    PQC_OPENSSL_KEYS,
    RSA_1024_PUBLIC_PEM
} from "../../samples/PKI.mjs";

const PARAMETER_SETS = ["ML-KEM-512", "ML-KEM-768", "ML-KEM-1024"];

const SHA256 = { op: "SHA2", args: ["256", 64, 160] };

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
 * Makes a test for an error, which is the output of the recipe.
 *
 * @param {string} op
 * @param {string} name
 * @param {string} input
 * @param {string[]} args
 * @param {string} expectedOutput
 * @returns {Object}
 */
function errorTest(op, name, input, args, expectedOutput) {
    return {
        name: `${op}: ${name}`,
        input,
        expectedOutput,
        recipeConfig: [{ op, args }]
    };
}

const generateError = (name, args, error) => errorTest("Generate ML-KEM Key Pair", name, "", args, error);
const encapsulateError = (name, input, args, error) => errorTest("ML-KEM Encapsulate", name, input, args, error);
const decapsulateError = (name, input, args, error) => errorTest("ML-KEM Decapsulate", name, input, args, error);

/**
 * Makes a test that generates a random key pair, encapsulates with the public key, decapsulates with
 * the private key and compares both shared secrets.
 *
 * @param {string} parameterSet
 * @param {string} format
 * @returns {Object}
 */
function roundTripTest(parameterSet, format) {
    const isHex = format === "Hex";
    return {
        name: `ML-KEM round trip: ${parameterSet}, ${format}`,
        input: "",
        expectedOutput: "Same secret",
        recipeConfig: [
            { op: "Generate ML-KEM Key Pair", args: [parameterSet, format, ""] },
            // $R0: the private key. In PEM format: the whole output, which starts with the public key.
            { op: "Register", args: [isHex ? "Private key: (.*)" : "([\\s\\S]*)", false, false, false] },
            ...(isHex ? [
                { op: "Regular expression", args: ["User defined", "(?<=Public key: ).*", false, false, false, false, false, false, "List matches"] }
            ] : []),
            { op: "ML-KEM Encapsulate", args: [""] },
            // $R1: the shared secret
            { op: "Register", args: ["Shared secret: (.{64})$", false, false, false] },
            { op: "Regular expression", args: ["User defined", "(?<=Ciphertext: ).*", false, false, false, false, false, false, "List matches"] },
            { op: "ML-KEM Decapsulate", args: ["$R0"] },
            { op: "Find / Replace", args: [{ option: "Simple string", string: "$R1" }, "Same secret", true, false, false, false] }
        ]
    };
}

TestRegister.addTests([
    // ===== Known answers =====
    ...PARAMETER_SETS.flatMap(parameterSet => {
        const acvp = ML_KEM_ACVP[parameterSet],
            openssl = ML_KEM_OPENSSL[parameterSet];
        return [
            {
                name: `Generate ML-KEM Key Pair: ${parameterSet}, ACVP vector`,
                input: "",
                expectedOutput: acvp.keysHash,
                recipeConfig: [{ op: "Generate ML-KEM Key Pair", args: [parameterSet, "Hex", acvp.seed] }, SHA256]
            },
            {
                name: `Generate ML-KEM Key Pair: ${parameterSet}, same PEM as OpenSSL`,
                input: "This input is ignored",
                expectedOutput: openssl.pemHash,
                recipeConfig: [{ op: "Generate ML-KEM Key Pair", args: [parameterSet, "PEM", ML_KEM_OPENSSL_SEED] }, SHA256]
            },
            {
                name: `ML-KEM Encapsulate: ${parameterSet}, ACVP vector`,
                input: acvp.publicKey,
                expectedOutput: acvp.encapsulationHash,
                recipeConfig: [{ op: "ML-KEM Encapsulate", args: [acvp.randomness] }, SHA256]
            },
            {
                name: `ML-KEM Decapsulate: ${parameterSet}, OpenSSL ciphertext`,
                input: openssl.ciphertext,
                expectedOutput: openssl.secret,
                recipeConfig: [{ op: "ML-KEM Decapsulate", args: [PQC_OPENSSL_KEYS[parameterSet].seedPem] }]
            },
            {
                name: `ML-KEM Decapsulate: ${parameterSet}, modified ciphertext gives the secret of OpenSSL`,
                input: modify(openssl.ciphertext),
                expectedOutput: openssl.rejectedSecret,
                recipeConfig: [{ op: "ML-KEM Decapsulate", args: [PQC_OPENSSL_KEYS[parameterSet].seedPem] }]
            },
            roundTripTest(parameterSet, "PEM"),
            roundTripTest(parameterSet, "Hex"),
        ];
    }),
    {
        name: "ML-KEM Decapsulate: ciphertext in uppercase with colons and line breaks",
        input: ML_KEM_OPENSSL["ML-KEM-512"].ciphertext.toUpperCase().match(/.{2}/g).join(":").replace(/(.{48})/g, "$1\n"),
        expectedOutput: ML_KEM_OPENSSL["ML-KEM-512"].secret,
        recipeConfig: [{ op: "ML-KEM Decapsulate", args: [PQC_OPENSSL_KEYS["ML-KEM-512"].seedPem] }]
    },

    // ===== Invalid input: Generate ML-KEM Key Pair =====
    generateError("unknown parameter set", ["ML-KEM-256", "PEM", ""],
        "Parameter set must be one of the following: ML-KEM-512, ML-KEM-768, ML-KEM-1024."),
    generateError("seed is not hex", ["ML-KEM-768", "PEM", "seed"],
        "Seed is not valid hex."),
    generateError("seed with an odd number of digits", ["ML-KEM-768", "PEM", ML_KEM_OPENSSL_SEED.slice(1)],
        "Seed is not valid hex: odd number of digits."),
    generateError("seed too short", ["ML-KEM-768", "PEM", ML_KEM_OPENSSL_SEED.slice(2)],
        "Invalid ML-KEM-768 seed: expected 64 bytes, got 63."),
    generateError("seed too long", ["ML-KEM-1024", "Hex", ML_KEM_OPENSSL_SEED + "40"],
        "Invalid ML-KEM-1024 seed: expected 64 bytes, got 65."),
    generateError("seed over the maximum length of the argument", ["ML-KEM-768", "PEM", "00".repeat(129)],
        "Seed length cannot exceed 256."),

    // ===== Invalid input: ML-KEM Encapsulate =====
    encapsulateError("empty input", "", [""],
        "Please enter a public key."),
    encapsulateError("input is not a key", "hello", [""],
        "Public key is not valid hex."),
    encapsulateError("bad PEM", "-----BEGIN PUBLIC KEY-----\nAAA\n-----END PUBLIC KEY-----", [""],
        "The PEM block is not valid Base64."),
    encapsulateError("RSA key", RSA_1024_PUBLIC_PEM, [""],
        "Provided key is not an ML-KEM key (algorithm OID 1.2.840.113549.1.1.1)."),
    encapsulateError("ML-DSA key", "00".repeat(1312), [""],
        "Provided key is an ML-DSA-44 key, not an ML-KEM key."),
    encapsulateError("private key", PQC_OPENSSL_KEYS["ML-KEM-512"].seedPem, [""],
        "Provided key is a private key, but a public key is required."),
    encapsulateError("key of the wrong length", ML_KEM_ACVP["ML-KEM-512"].publicKey.slice(2), [""],
        "Invalid ML-KEM public key length: 799 bytes. Expected one of: 800, 1184, 1568."),
    encapsulateError("key with a coefficient out of range", "ff".repeat(800), [""],
        "Invalid ML-KEM-512 public key: a coefficient is out of range."),
    encapsulateError("randomness is not hex", ML_KEM_ACVP["ML-KEM-512"].publicKey, ["random"],
        "Randomness is not valid hex."),
    encapsulateError("randomness of the wrong length", ML_KEM_ACVP["ML-KEM-512"].publicKey, ["00".repeat(31)],
        "Invalid ML-KEM-512 randomness: expected 32 bytes, got 31."),
    encapsulateError("input over the maximum length", "00".repeat(16385), [""],
        "Public key is too long: expected at most 32768 characters, got 32770."),
    encapsulateError("randomness over the maximum length of the argument", ML_KEM_ACVP["ML-KEM-512"].publicKey, ["00".repeat(129)],
        "Randomness length cannot exceed 256."),

    // ===== Invalid input: ML-KEM Decapsulate =====
    decapsulateError("no private key", ML_KEM_OPENSSL["ML-KEM-512"].ciphertext, [""],
        "Private key cannot be empty."),
    decapsulateError("blank private key", ML_KEM_OPENSSL["ML-KEM-512"].ciphertext, [" \n"],
        "Please enter a private key."),
    decapsulateError("public key", ML_KEM_OPENSSL["ML-KEM-512"].ciphertext, [ML_KEM_ACVP["ML-KEM-512"].publicKey],
        "Provided key is a public key, but a private key is required."),
    decapsulateError("ML-DSA key", ML_KEM_OPENSSL["ML-KEM-512"].ciphertext, [PQC_OPENSSL_KEYS["ML-DSA-44"].seedPem],
        "Provided key is an ML-DSA-44 key, not an ML-KEM key."),
    decapsulateError("raw seed", ML_KEM_OPENSSL["ML-KEM-512"].ciphertext, [ML_KEM_OPENSSL_SEED],
        "Provided key is a seed, which does not identify the ML-KEM parameter set. Use a PEM key or the expanded private key."),
    decapsulateError("corrupt private key", ML_KEM_OPENSSL["ML-KEM-512"].ciphertext, ["00".repeat(1632)],
        "Invalid ML-KEM-512 private key: the key is corrupt."),
    decapsulateError("private key over the maximum length of the argument", ML_KEM_OPENSSL["ML-KEM-512"].ciphertext, ["00".repeat(16385)],
        "Private key length cannot exceed 32768."),
    decapsulateError("ciphertext over the maximum length", "00".repeat(16385), [PQC_OPENSSL_KEYS["ML-KEM-512"].seedPem],
        "Ciphertext is too long: expected at most 32768 characters, got 32770."),
    decapsulateError("empty ciphertext", "", [PQC_OPENSSL_KEYS["ML-KEM-512"].seedPem],
        "Ciphertext is empty."),
    decapsulateError("ciphertext is not hex", "hello", [PQC_OPENSSL_KEYS["ML-KEM-512"].seedPem],
        "Ciphertext is not valid hex."),
    decapsulateError("truncated ciphertext", ML_KEM_OPENSSL["ML-KEM-512"].ciphertext.slice(2), [PQC_OPENSSL_KEYS["ML-KEM-512"].seedPem],
        "Invalid ML-KEM-512 ciphertext: expected 768 bytes, got 767."),
    decapsulateError("ciphertext of another parameter set", ML_KEM_OPENSSL["ML-KEM-512"].ciphertext, [PQC_OPENSSL_KEYS["ML-KEM-768"].seedPem],
        "Invalid ML-KEM-768 ciphertext: expected 1088 bytes, got 768."),
]);

/**
 * Libsodium Sealed Box Decrypt tests.
 *
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";

const PRIVATE_KEY = "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f";
const WRONG_PRIVATE_KEY = "ff".repeat(32);

// Generated with crypto_box_seal() in native libsodium 1.0.22.
const BINARY_CIPHERTEXT = "3eb1d4b61b7e7dd1ea9e94635e34996a557e7e454843e020ee127065cda69017e" +
    "e3ae7d02a27924df5dbb15a2ba05548c6cceb42b7277a16d3207baf962469f4278a10360a54050a689c07067759b86de299036b0bce";
const EMPTY_CIPHERTEXT = "1de379843248c57b5217ef3ed7f0b34db6493b84a22b4c9a31e75a0533892275c832dd3049402ba921f8f6880473eac2";

TestRegister.addTests([
    {
        name: "Libsodium Sealed Box Decrypt: binary plaintext from a native sealed box",
        input: BINARY_CIPHERTEXT,
        expectedOutput: "437962657243686566206c6962736f6469756d20696e7465726f7065726162696c69747900ff",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "Libsodium Sealed Box Decrypt", args: [PRIVATE_KEY] },
            { op: "To Hex", args: ["None", 0] },
        ],
    },
    {
        name: "Libsodium Sealed Box Decrypt: empty plaintext from a native sealed box",
        input: EMPTY_CIPHERTEXT,
        expectedOutput: "",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "Libsodium Sealed Box Decrypt", args: [PRIVATE_KEY] },
        ],
    },
    {
        name: "Libsodium Sealed Box Decrypt: empty private key",
        input: BINARY_CIPHERTEXT,
        expectedOutput: "Recipient private key cannot be empty.",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "Libsodium Sealed Box Decrypt", args: [""] },
        ],
    },
    {
        name: "Libsodium Sealed Box Decrypt: short private key",
        input: BINARY_CIPHERTEXT,
        expectedOutput: "Recipient private key must be a 32-byte X25519 key encoded as Hex or Base64.",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "Libsodium Sealed Box Decrypt", args: ["00".repeat(31)] },
        ],
    },
    {
        name: "Libsodium Sealed Box Decrypt: wrong private key",
        input: BINARY_CIPHERTEXT,
        expectedOutput: "Unable to decrypt the sealed box with the recipient private key.",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "Libsodium Sealed Box Decrypt", args: [WRONG_PRIVATE_KEY] },
        ],
    },
    {
        name: "Libsodium Sealed Box Decrypt: tampered ciphertext",
        input: BINARY_CIPHERTEXT.slice(0, -2) + "00",
        expectedOutput: "Unable to decrypt the sealed box with the recipient private key.",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "Libsodium Sealed Box Decrypt", args: [PRIVATE_KEY] },
        ],
    },
    {
        name: "Libsodium Sealed Box Decrypt: ciphertext below minimum length",
        input: EMPTY_CIPHERTEXT.slice(0, -2),
        expectedOutput: "Sealed box ciphertext must be at least 48 bytes.",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "Libsodium Sealed Box Decrypt", args: [PRIVATE_KEY] },
        ],
    },
]);

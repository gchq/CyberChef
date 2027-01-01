/**
 * Libsodium Sealed Box Encrypt tests.
 *
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";

const PUBLIC_KEY_HEX = "8f40c5adb68f25624ae5b214ea767a6ec94d829d3d7b5e1ad1ba6f3e2138285f";
const PUBLIC_KEY_BASE64 = "j0DFrbaPJWJK5bIU6nZ6bslNgp09e14a0bpvPiE4KF8=";
const PRIVATE_KEY_HEX = "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f";
const PRIVATE_KEY_BASE64 = "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=";

TestRegister.addTests([
    {
        name: "Libsodium Sealed Box Encrypt: UTF-8 round trip with Base64 public key",
        input: "Hello, 世界 🌍",
        expectedOutput: "Hello, 世界 🌍",
        recipeConfig: [
            { op: "Libsodium Sealed Box Encrypt", args: [PUBLIC_KEY_BASE64] },
            { op: "Libsodium Sealed Box Decrypt", args: [PRIVATE_KEY_HEX] },
        ],
    },
    {
        name: "Libsodium Sealed Box Encrypt: empty plaintext round trip with Hex public key",
        input: "",
        expectedOutput: "",
        recipeConfig: [
            { op: "Libsodium Sealed Box Encrypt", args: [PUBLIC_KEY_HEX] },
            { op: "Libsodium Sealed Box Decrypt", args: [PRIVATE_KEY_BASE64] },
        ],
    },
    {
        name: "Libsodium Sealed Box Encrypt: 48 bytes of sealed box overhead",
        input: "a",
        expectedMatch: /^[0-9a-f]{98}$/,
        recipeConfig: [
            { op: "Libsodium Sealed Box Encrypt", args: [PUBLIC_KEY_HEX] },
            { op: "To Hex", args: ["None", 0] },
        ],
    },
    {
        name: "Libsodium Sealed Box Encrypt: empty public key",
        input: "message",
        expectedOutput: "Recipient public key cannot be empty.",
        recipeConfig: [
            { op: "Libsodium Sealed Box Encrypt", args: [""] },
        ],
    },
    {
        name: "Libsodium Sealed Box Encrypt: malformed public key",
        input: "message",
        expectedOutput: "Recipient public key must be a 32-byte X25519 key encoded as Hex or Base64.",
        recipeConfig: [
            { op: "Libsodium Sealed Box Encrypt", args: ["g".repeat(64)] },
        ],
    },
    {
        name: "Libsodium Sealed Box Encrypt: non-canonical Base64 public key",
        input: "message",
        expectedOutput: "Recipient public key must be a 32-byte X25519 key encoded as Hex or Base64.",
        recipeConfig: [
            { op: "Libsodium Sealed Box Encrypt", args: [PUBLIC_KEY_BASE64.slice(0, -2) + "9="] },
        ],
    },
    {
        name: "Libsodium Sealed Box Encrypt: low-order public key",
        input: "message",
        expectedOutput: "Unable to encrypt with the recipient public key.",
        recipeConfig: [
            { op: "Libsodium Sealed Box Encrypt", args: ["00".repeat(32)] },
        ],
    },
]);

/**
 * Derive PBKDF2 key tests.
 *
 * Known answer vectors from RFC 6070 for PBKDF2 with HMAC SHA1, together with
 * the widely published PBKDF2 with HMAC SHA256 vectors. The key size argument
 * is given in bits so a twenty byte output uses 160 and a thirty two byte
 * output uses 256.
 *
 * @author quantova-inc
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */
import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "Derive PBKDF2 key RFC 6070 SHA1 one iteration",
        input: "",
        expectedOutput: "0c60c80f961f0e71f3a9b524af6012062fe037a6",
        recipeConfig: [
            {
                "op": "Derive PBKDF2 key",
                "args": [
                    {"option": "UTF8", "string": "password"},
                    160,
                    1,
                    "SHA1",
                    {"option": "UTF8", "string": "salt"}
                ]
            }
        ]
    },
    {
        name: "Derive PBKDF2 key RFC 6070 SHA1 two iterations",
        input: "",
        expectedOutput: "ea6c014dc72d6f8ccd1ed92ace1d41f0d8de8957",
        recipeConfig: [
            {
                "op": "Derive PBKDF2 key",
                "args": [
                    {"option": "UTF8", "string": "password"},
                    160,
                    2,
                    "SHA1",
                    {"option": "UTF8", "string": "salt"}
                ]
            }
        ]
    },
    {
        name: "Derive PBKDF2 key RFC 6070 SHA1 four thousand ninety six iterations",
        input: "",
        expectedOutput: "4b007901b765489abead49d926f721d065a429c1",
        recipeConfig: [
            {
                "op": "Derive PBKDF2 key",
                "args": [
                    {"option": "UTF8", "string": "password"},
                    160,
                    4096,
                    "SHA1",
                    {"option": "UTF8", "string": "salt"}
                ]
            }
        ]
    },
    {
        name: "Derive PBKDF2 key SHA256 one iteration",
        input: "",
        expectedOutput: "120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b",
        recipeConfig: [
            {
                "op": "Derive PBKDF2 key",
                "args": [
                    {"option": "UTF8", "string": "password"},
                    256,
                    1,
                    "SHA256",
                    {"option": "UTF8", "string": "salt"}
                ]
            }
        ]
    },
    {
        name: "Derive PBKDF2 key SHA256 four thousand ninety six iterations",
        input: "",
        expectedOutput: "c5e478d59288c841aa530db6845c4c8d962893a001ce4e11a4963873aa98134a",
        recipeConfig: [
            {
                "op": "Derive PBKDF2 key",
                "args": [
                    {"option": "UTF8", "string": "password"},
                    256,
                    4096,
                    "SHA256",
                    {"option": "UTF8", "string": "salt"}
                ]
            }
        ]
    }
]);

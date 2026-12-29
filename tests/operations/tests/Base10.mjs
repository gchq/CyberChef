/**
 * Base10 tests.
 *
 * @author Leon Zandman [leon@wirwar.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";

// The examples of https://huonw.github.io/blog/2024/03/qr-base10-base64/
const ARTICLE_JSON = '{"t":"covid19_business","bid":"121321","bname":"Test NSW Government QR code","baddress":"Business address goes here "}';
const ARTICLE_DIGITS = "072685680885510189821994892577900638215789419258463239488533499278955911240512279111633336286737089008384293066931974311305533337894591404330656702603998035920596585517131555967430155259257402711671699276432408209151397638174974409842883898456527289026013404155725275860173673194594939";

// 20 bytes: two full chunks and a partial one. The digits were checked against digitEncode of the CTAP 2.2 specification
const FIDO_HEX = "010e1b2835424f5c697683909daab7c4d1deebf8";
const FIDO_DIGITS = "2230931923370342548023990047238492273691939292343";

// The number of digits of a partial FIDO chunk of 1 to 6 bytes
const FIDO_PARTIAL_DIGITS = [3, 5, 8, 10, 13, 15];

/**
 * Returns the recipe that encodes hex input to Base10.
 *
 * @param {string} format
 * @returns {Object[]}
 */
function encodeHex(format) {
    return [
        { op: "From Hex", args: ["None"] },
        { op: "To Base10", args: [format] }
    ];
}

/**
 * Returns the recipe that decodes Base10 input to hex.
 *
 * @param {string} format
 * @param {boolean} [removeNonAlphChars=true]
 * @returns {Object[]}
 */
function decodeToHex(format, removeNonAlphChars = true) {
    return [
        { op: "From Base10", args: [format, removeNonAlphChars] },
        { op: "To Hex", args: ["None", 0] }
    ];
}

TestRegister.addTests([
    {
        name: "To Base10: nothing",
        input: "",
        expectedOutput: "",
        recipeConfig: [{ op: "To Base10", args: ["Single integer"] }]
    },
    {
        name: "To Base10: abc",
        input: "abc",
        expectedOutput: "06513249",
        recipeConfig: [{ op: "To Base10", args: ["Single integer"] }]
    },
    {
        name: "To Base10: one byte",
        input: "01",
        expectedOutput: "001",
        recipeConfig: encodeHex("Single integer")
    },
    {
        name: "To Base10: three bytes",
        input: "123456",
        expectedOutput: "05649426",
        recipeConfig: encodeHex("Single integer")
    },
    {
        name: "To Base10: zero bytes keep their length",
        input: "0000",
        expectedOutput: "00000",
        recipeConfig: encodeHex("Single integer")
    },
    {
        name: "To Base10: largest value",
        input: "ffff",
        expectedOutput: "65535",
        recipeConfig: encodeHex("Single integer")
    },
    {
        name: "To Base10: the article's JSON",
        input: ARTICLE_JSON,
        expectedOutput: ARTICLE_DIGITS,
        recipeConfig: [{ op: "To Base10", args: ["Single integer"] }]
    },
    {
        name: "To Base10: the same bytes as the FIDO test",
        input: FIDO_HEX,
        expectedOutput: "1421089796593940773691109279787042314245069540865",
        recipeConfig: encodeHex("Single integer")
    },
    {
        name: "To Base10: input over the limit",
        input: "00".repeat(100001),
        expectedOutput: 'The input is too long: the "Single integer" format takes at most 100000 bytes.',
        recipeConfig: encodeHex("Single integer")
    },
    {
        name: "To Base10, FIDO: nothing",
        input: "",
        expectedOutput: "",
        recipeConfig: [{ op: "To Base10", args: ["FIDO"] }]
    },
    {
        name: "To Base10, FIDO: full and partial chunks",
        input: FIDO_HEX,
        expectedOutput: FIDO_DIGITS,
        recipeConfig: encodeHex("FIDO")
    },
    {
        name: "To Base10, FIDO: largest full chunk",
        input: "ffffffffffffff",
        expectedOutput: "72057594037927935",
        recipeConfig: encodeHex("FIDO")
    },
    ...FIDO_PARTIAL_DIGITS.map((digits, i) => ({
        name: `To Base10, FIDO: partial chunk of ${i + 1} bytes`,
        input: "00".repeat(7) + "01" + "00".repeat(i),
        expectedOutput: "0".repeat(17 + digits - 1) + "1",
        recipeConfig: encodeHex("FIDO")
    })),
    {
        name: "To Base10, FIDO: input over the single integer limit",
        input: "ff".repeat(100002),
        expectedMatch: /^(72057594037927935){14286}$/,
        recipeConfig: encodeHex("FIDO")
    },
    {
        name: "From Base10: nothing",
        input: "",
        expectedOutput: "",
        recipeConfig: [{ op: "From Base10", args: ["Single integer", true] }]
    },
    {
        name: "From Base10: abc",
        input: "06513249",
        expectedOutput: "abc",
        recipeConfig: [{ op: "From Base10", args: ["Single integer", true] }]
    },
    {
        name: "From Base10: one byte",
        input: "001",
        expectedOutput: "01",
        recipeConfig: decodeToHex("Single integer")
    },
    {
        name: "From Base10: zero bytes keep their length",
        input: "00000",
        expectedOutput: "0000",
        recipeConfig: decodeToHex("Single integer")
    },
    {
        name: "From Base10: largest value",
        input: "65535",
        expectedOutput: "ffff",
        recipeConfig: decodeToHex("Single integer")
    },
    {
        name: "From Base10: the article's JSON",
        input: ARTICLE_DIGITS,
        expectedOutput: ARTICLE_JSON,
        recipeConfig: [{ op: "From Base10", args: ["Single integer", true] }]
    },
    {
        name: "From Base10: other characters are removed",
        input: "https://example.com/?data=065 132\n49\n",
        expectedOutput: "abc",
        recipeConfig: [{ op: "From Base10", args: ["Single integer", true] }]
    },
    {
        name: "From Base10: other characters are an error when they are kept",
        input: "0651 3249",
        expectedOutput: "Invalid Base10 character at position 4: only the digits 0-9 are allowed.",
        recipeConfig: [{ op: "From Base10", args: ["Single integer", false] }]
    },
    {
        name: "From Base10: invalid number of digits",
        input: "0651324",
        expectedOutput: "Invalid Base10 length (7): no whole number of bytes takes that many digits.",
        recipeConfig: [{ op: "From Base10", args: ["Single integer", true] }]
    },
    {
        name: "From Base10: too few digits for one byte",
        input: "12",
        expectedOutput: "Invalid Base10 length (2): no whole number of bytes takes that many digits.",
        recipeConfig: [{ op: "From Base10", args: ["Single integer", true] }]
    },
    {
        name: "From Base10: value too large for its length",
        input: "65536",
        expectedOutput: "Invalid Base10 data: the value takes more than 16 bits.",
        recipeConfig: [{ op: "From Base10", args: ["Single integer", true] }]
    },
    {
        name: "From Base10: input over the limit",
        input: "0".repeat(240825),
        expectedOutput: 'The input is too long: the "Single integer" format takes at most 240824 digits.',
        recipeConfig: [{ op: "From Base10", args: ["Single integer", true] }]
    },
    {
        name: "From Base10, FIDO: nothing",
        input: "",
        expectedOutput: "",
        recipeConfig: [{ op: "From Base10", args: ["FIDO", true] }]
    },
    {
        name: "From Base10, FIDO: full and partial chunks",
        input: FIDO_DIGITS,
        expectedOutput: FIDO_HEX,
        recipeConfig: decodeToHex("FIDO")
    },
    {
        name: "From Base10, FIDO: the QR code's prefix is removed",
        input: "FIDO:/" + FIDO_DIGITS,
        expectedOutput: FIDO_HEX,
        recipeConfig: decodeToHex("FIDO")
    },
    {
        name: "From Base10, FIDO: the QR code's prefix is an error when it is kept",
        input: "FIDO:/" + FIDO_DIGITS,
        expectedOutput: "Invalid Base10 character at position 0: only the digits 0-9 are allowed.",
        recipeConfig: decodeToHex("FIDO", false)
    },
    ...FIDO_PARTIAL_DIGITS.map((digits, i) => ({
        name: `From Base10, FIDO: partial chunk of ${i + 1} bytes`,
        input: "0".repeat(17 + digits - 1) + "1",
        expectedOutput: "00".repeat(7) + "01" + "00".repeat(i),
        recipeConfig: decodeToHex("FIDO")
    })),
    {
        name: "From Base10, FIDO: invalid number of digits in the last chunk",
        input: FIDO_DIGITS + "0",
        expectedOutput: "Invalid Base10 length (16): no whole number of bytes takes that many digits.",
        recipeConfig: decodeToHex("FIDO")
    },
    {
        name: "From Base10, FIDO: chunk value too large",
        input: "72057594037927936",
        expectedOutput: "Invalid Base10 data: the value takes more than 56 bits.",
        recipeConfig: decodeToHex("FIDO")
    }
]);

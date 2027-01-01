/**
 * Base62 tests.
 *
 * @author tcode2k16 [tcode2k16@gmail.com]
 *
 * @copyright Crown Copyright 2018
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "To Base62: nothing",
        input: "",
        expectedOutput: "",
        recipeConfig: [
            {
                op: "To Base62",
                args: ["0-9A-Za-z"],
            },
        ],
    },
    {
        name: "To Base62: Hello, World!",
        input: "Hello, World!",
        expectedOutput: "1wJfrzvdbtXUOlUjUf",
        recipeConfig: [
            {
                op: "To Base62",
                args: ["0-9A-Za-z"],
            },
        ],
    },
    {
        name: "To Base62: UTF-8",
        input: "ნუ პანიკას",
        expectedOutput: "BPDNbjoGvDCDzHbKT77eWg0vGQrJuWRXltuRVZ",
        recipeConfig: [
            {
                op: "To Base62",
                args: ["0-9A-Za-z"],
            },
        ],
    },
    {
        name: "From Base62: nothing",
        input: "",
        expectedOutput: "",
        recipeConfig: [
            {
                op: "From Base62",
                args: ["0-9A-Za-z"],
            },
        ],
    },
    {
        name: "From Base62: Hello, World!",
        input: "1wJfrzvdbtXUOlUjUf",
        expectedOutput: "Hello, World!",
        recipeConfig: [
            {
                op: "From Base62",
                args: ["0-9A-Za-z"],
            },
        ],
    },
    {
        name: "From Base62: UTF-8",
        input: "BPDNbjoGvDCDzHbKT77eWg0vGQrJuWRXltuRVZ",
        expectedOutput: "ნუ პანიკას",
        recipeConfig: [
            {
                op: "From Base62",
                args: ["0-9A-Za-z"],
            },
        ],
    },
    {
        name: "Base62: leading zero bytes round trip",
        input: "0010",
        expectedOutput: "00 10",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "To Base62", args: ["0-9A-Za-z"] },
            { op: "From Base62", args: ["0-9A-Za-z"] },
            { op: "To Hex", args: ["Space"] },
        ],
    },
    {
        name: "To Base62: all-zero buffer",
        input: "0000",
        expectedOutput: "00",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "To Base62", args: ["0-9A-Za-z"] },
        ],
    },
    {
        name: "From Base62: all-zero buffer",
        input: "00",
        expectedOutput: "00 00",
        recipeConfig: [
            { op: "From Base62", args: ["0-9A-Za-z"] },
            { op: "To Hex", args: ["Space"] },
        ],
    },
    {
        name: "Base62: single zero byte still encodes as one zero digit",
        input: "00",
        expectedOutput: "0",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "To Base62", args: ["0-9A-Za-z"] },
        ],
    },
    {
        name: "From Base62: single zero digit",
        input: "0",
        expectedOutput: "00",
        recipeConfig: [
            { op: "From Base62", args: ["0-9A-Za-z"] },
            { op: "To Hex", args: ["Space"] },
        ],
    },
    {
        name: "Base62: internal zero bytes are unchanged",
        input: "0100",
        expectedOutput: "01 00",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "To Base62", args: ["0-9A-Za-z"] },
            { op: "From Base62", args: ["0-9A-Za-z"] },
            { op: "To Hex", args: ["Space"] },
        ],
    },
    {
        name: "Base62: custom alphabet preserves leading zeros",
        input: "0001",
        expectedOutput: "00 01",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "To Base62", args: ["A-Za-z0-9"] },
            { op: "From Base62", args: ["A-Za-z0-9"] },
            { op: "To Hex", args: ["Space"] },
        ],
    },
]);

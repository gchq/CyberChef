/**
 * Raw Deflate tests.
 *
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "Raw Deflate: empty input, Fixed Huffman Coding",
        input: "",
        expectedOutput: "0300",
        recipeConfig: [
            {
                op: "Raw Deflate",
                args: ["Fixed Huffman Coding"]
            },
            {
                op: "To Hex",
                args: ["None"]
            }
        ]
    },
    {
        name: "Raw Deflate: empty input, Dynamic Huffman Coding",
        input: "",
        expectedOutput: "05c0810800000000207feb03",
        recipeConfig: [
            {
                op: "Raw Deflate",
                args: ["Dynamic Huffman Coding"]
            },
            {
                op: "To Hex",
                args: ["None"]
            }
        ]
    },
    {
        name: "Raw Deflate: empty input, None (Store)",
        input: "",
        expectedOutput: "010000ffff",
        recipeConfig: [
            {
                op: "Raw Deflate",
                args: ["None (Store)"]
            },
            {
                op: "To Hex",
                args: ["None"]
            }
        ]
    },
    {
        name: "Raw Deflate: empty input round-trips through Raw Inflate (Fixed)",
        input: "",
        expectedOutput: "",
        recipeConfig: [
            {
                op: "Raw Deflate",
                args: ["Fixed Huffman Coding"]
            },
            {
                op: "Raw Inflate",
                args: [0, 0, "Adaptive", false, true]
            }
        ]
    },
    {
        name: "Raw Deflate: empty input round-trips through Raw Inflate (Dynamic)",
        input: "",
        expectedOutput: "",
        recipeConfig: [
            {
                op: "Raw Deflate",
                args: ["Dynamic Huffman Coding"]
            },
            {
                op: "Raw Inflate",
                args: [0, 0, "Adaptive", false, true]
            }
        ]
    },
    {
        name: "Raw Deflate: empty input round-trips through Raw Inflate (Store)",
        input: "",
        expectedOutput: "",
        recipeConfig: [
            {
                op: "Raw Deflate",
                args: ["None (Store)"]
            },
            {
                op: "Raw Inflate",
                args: [0, 0, "Adaptive", false, true]
            }
        ]
    },
    {
        name: "Raw Deflate: non-empty input, Fixed Huffman Coding",
        input: "hello",
        expectedOutput: "cb48cdc9c90700",
        recipeConfig: [
            {
                op: "Raw Deflate",
                args: ["Fixed Huffman Coding"]
            },
            {
                op: "To Hex",
                args: ["None"]
            }
        ]
    },
    {
        name: "Raw Deflate: non-empty input, None (Store)",
        input: "hello",
        expectedOutput: "010500faff68656c6c6f",
        recipeConfig: [
            {
                op: "Raw Deflate",
                args: ["None (Store)"]
            },
            {
                op: "To Hex",
                args: ["None"]
            }
        ]
    },
    {
        name: "Raw Deflate: non-empty input round-trips through Raw Inflate",
        input: "The quick brown fox jumps over the lazy dog",
        expectedOutput: "The quick brown fox jumps over the lazy dog",
        recipeConfig: [
            {
                op: "Raw Deflate",
                args: ["Dynamic Huffman Coding"]
            },
            {
                op: "Raw Inflate",
                args: [0, 0, "Adaptive", false, true]
            }
        ]
    }
]);

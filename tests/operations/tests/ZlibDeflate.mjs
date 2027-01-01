/**
 * Zlib Deflate tests.
 *
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "Zlib Deflate: empty input, Fixed Huffman Coding",
        input: "",
        expectedOutput: "785e030000000001",
        recipeConfig: [
            {
                op: "Zlib Deflate",
                args: ["Fixed Huffman Coding"]
            },
            {
                op: "To Hex",
                args: ["None"]
            }
        ]
    },
    {
        name: "Zlib Deflate: empty input, Dynamic Huffman Coding",
        input: "",
        expectedOutput: "789c05c0810800000000207feb0300000001",
        recipeConfig: [
            {
                op: "Zlib Deflate",
                args: ["Dynamic Huffman Coding"]
            },
            {
                op: "To Hex",
                args: ["None"]
            }
        ]
    },
    {
        name: "Zlib Deflate: empty input, None (Store)",
        input: "",
        expectedOutput: "7801010000ffff00000001",
        recipeConfig: [
            {
                op: "Zlib Deflate",
                args: ["None (Store)"]
            },
            {
                op: "To Hex",
                args: ["None"]
            }
        ]
    },
    {
        name: "Zlib Deflate: empty input round-trips through Zlib Inflate (Fixed)",
        input: "",
        expectedOutput: "",
        recipeConfig: [
            {
                op: "Zlib Deflate",
                args: ["Fixed Huffman Coding"]
            },
            {
                op: "Zlib Inflate",
                args: [0, 0, "Adaptive", false, true]
            }
        ]
    },
    {
        name: "Zlib Deflate: empty input round-trips through Zlib Inflate (Dynamic)",
        input: "",
        expectedOutput: "",
        recipeConfig: [
            {
                op: "Zlib Deflate",
                args: ["Dynamic Huffman Coding"]
            },
            {
                op: "Zlib Inflate",
                args: [0, 0, "Adaptive", false, true]
            }
        ]
    },
    {
        name: "Zlib Deflate: empty input round-trips through Zlib Inflate (Store)",
        input: "",
        expectedOutput: "",
        recipeConfig: [
            {
                op: "Zlib Deflate",
                args: ["None (Store)"]
            },
            {
                op: "Zlib Inflate",
                args: [0, 0, "Adaptive", false, true]
            }
        ]
    },
    {
        name: "Zlib Deflate: non-empty input, Fixed Huffman Coding",
        input: "hello",
        expectedOutput: "785ecb48cdc9c90700062c0215",
        recipeConfig: [
            {
                op: "Zlib Deflate",
                args: ["Fixed Huffman Coding"]
            },
            {
                op: "To Hex",
                args: ["None"]
            }
        ]
    },
    {
        name: "Zlib Deflate: non-empty input round-trips through Zlib Inflate",
        input: "The quick brown fox jumps over the lazy dog",
        expectedOutput: "The quick brown fox jumps over the lazy dog",
        recipeConfig: [
            {
                op: "Zlib Deflate",
                args: ["Dynamic Huffman Coding"]
            },
            {
                op: "Zlib Inflate",
                args: [0, 0, "Adaptive", false, true]
            }
        ]
    }
]);

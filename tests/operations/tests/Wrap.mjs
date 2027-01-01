/**
 * @author 0xff1ce [github.com/0xff1ce]
 * @copyright Crown Copyright 2024
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    // Add tests specific to the Wrap operation
    {
        name: "Wrap text at 64 characters",
        input: "A".repeat(128),  // Generate an input string of 128 'A' characters
        expectedOutput: "A".repeat(64) + "\n" + "A".repeat(64),  // Expected output with a line break after 64 characters
        recipeConfig: [
            {
                "op": "Wrap",
                "args": [64]
            },
        ],
    },
    {
        name: "Wrap text at 32 characters",
        input: "B".repeat(96),  // Generate an input string of 96 'B' characters
        expectedOutput: "B".repeat(32) + "\n" + "B".repeat(32) + "\n" + "B".repeat(32),  // Expected output with line breaks after every 32 characters
        recipeConfig: [
            {
                "op": "Wrap",
                "args": [32]
            },
        ],
    },
    {
        name: "Wrap text at 10 characters",
        input: "1234567890".repeat(10),  // Generate an input string by repeating '1234567890'
        expectedOutput: Array(10).fill("1234567890").join("\n"),  // Expected output with line breaks every 10 characters
        recipeConfig: [
            {
                "op": "Wrap",
                "args": [10]
            },
        ],
    },
    {
        name: "Wrap keeps blank lines between paragraphs",
        input: "abcdef\n\nghi",
        expectedOutput: "abcd\nef\n\nghi",
        recipeConfig: [
            {
                "op": "Wrap",
                "args": [4]
            },
        ],
    },
    {
        name: "Wrap keeps CRLF line endings and a trailing line break",
        input: "abcdef\r\n\r\nghi\r\n",
        expectedOutput: "abcd\nef\r\n\r\nghi\r\n",
        recipeConfig: [
            {
                "op": "Wrap",
                "args": [4]
            },
        ],
    },
    {
        name: "Wrap handles input containing only line breaks",
        input: "\n\n",
        expectedOutput: "\n\n",
        recipeConfig: [
            {
                "op": "Wrap",
                "args": [64]
            },
        ],
    },
    {
        name: "Wrap rejects zero line width",
        input: "hello",
        expectedOutput: "Line Width must be greater than or equal to 1.",
        recipeConfig: [
            {
                "op": "Wrap",
                "args": [0]
            },
        ],
    },
    {
        name: "Wrap rejects negative line width",
        input: "hello",
        expectedOutput: "Line Width must be greater than or equal to 1.",
        recipeConfig: [
            {
                "op": "Wrap",
                "args": [-1]
            },
        ],
    },
    {
        name: "Wrap rejects non-integer line width",
        input: "hello",
        expectedOutput: "Line Width must be an integer.",
        recipeConfig: [
            {
                "op": "Wrap",
                "args": [1.1]
            },
        ],
    },
    {
        name: "Wrap rejects excessive line width",
        input: "hello",
        expectedOutput: "Line Width must be less than or equal to 65536.",
        recipeConfig: [
            {
                "op": "Wrap",
                "args": [65537]
            },
        ],
    }
]);

/**
 * Escape Unicode Characters operation tests.
 *
 * @author mbogdanov
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */
import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "Escape Unicode Characters: U+ 4-digit BMP",
        input: "σου",
        expectedOutput: "U+03C3U+03BFU+03C5",
        recipeConfig: [
            {
                op: "Escape Unicode Characters",
                args: ["U+", false, 4, true],
            },
        ],
    },
    {
        name: "Escape Unicode Characters: U+ escapes following hex digit",
        input: "\ne",
        expectedOutput: "U+000AU+0065",
        recipeConfig: [
            {
                op: "Escape Unicode Characters",
                args: ["U+", false, 4, true],
            },
        ],
    },
    {
        name: "Escape Unicode Characters: U+ escapes following digit",
        input: "ß2",
        expectedOutput: "U+00DFU+0032",
        recipeConfig: [
            {
                op: "Escape Unicode Characters",
                args: ["U+", false, 4, true],
            },
        ],
    },
    {
        name: "Escape Unicode Characters: U+ leaves non-hex ASCII after escape",
        input: "ß-2",
        expectedOutput: "U+00DF-2",
        recipeConfig: [
            {
                op: "Escape Unicode Characters",
                args: ["U+", false, 4, true],
            },
        ],
    },
    {
        name: "Escape Unicode Characters: U+ astral plane emoji",
        input: "😀",
        expectedOutput: "U+1F600",
        recipeConfig: [
            {
                op: "Escape Unicode Characters",
                args: ["U+", false, 4, true],
            },
        ],
    },
    {
        name: "Escape Unicode Characters: U+ astral emoji escapes following hex digit",
        input: "😀b",
        expectedOutput: "U+1F600U+0062",
        recipeConfig: [
            {
                op: "Escape Unicode Characters",
                args: ["U+", false, 4, true],
            },
        ],
    },
    {
        name: "Escape Unicode Characters: U+ 6-digit escape does not escape following hex digit",
        input: "\u{100000}b",
        expectedOutput: "U+100000b",
        recipeConfig: [
            {
                op: "Escape Unicode Characters",
                args: ["U+", false, 4, true],
            },
        ],
    },
    {
        name: "Escape Unicode Characters: U+ round trip with Unescape",
        input: "ß2 €b4\t7Fc 😀b",
        expectedOutput: "ß2 €b4\t7Fc 😀b",
        recipeConfig: [
            {
                op: "Escape Unicode Characters",
                args: ["U+", false, 4, true],
            },
            {
                op: "Unescape Unicode Characters",
                args: ["U+"],
            },
        ],
    },
]);

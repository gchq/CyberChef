/**
 * Sort tests.
 *
 * @copyright Crown Copyright 2027
 * @license Apache-2.0
 */
import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "Sort - Numeric: shared prefix, ascending input",
        input: "x2\nx10",
        expectedOutput: "x2\nx10",
        recipeConfig: [
            {
                op: "Sort",
                args: ["Line feed", false, "Numeric"]
            }
        ],
    },
    {
        name: "Sort - Numeric: shared prefix, descending input",
        input: "x10\nx2",
        expectedOutput: "x2\nx10",
        recipeConfig: [
            {
                op: "Sort",
                args: ["Line feed", false, "Numeric"]
            }
        ],
    },
    {
        name: "Sort - Numeric: shared prefix, reversed",
        input: "x2\nx10",
        expectedOutput: "x10\nx2",
        recipeConfig: [
            {
                op: "Sort",
                args: ["Line feed", true, "Numeric"]
            }
        ],
    },
    {
        name: "Sort - Numeric: value that extends another value",
        input: "10\n10.1",
        expectedOutput: "10\n10.1",
        recipeConfig: [
            {
                op: "Sort",
                args: ["Line feed", false, "Numeric"]
            }
        ],
    },
    {
        name: "Sort - Numeric: mixed letters and numbers",
        input: "a2b9\na10b2\na2b10\na10b10\na2",
        expectedOutput: "a2\na2b9\na2b10\na10b2\na10b10",
        recipeConfig: [
            {
                op: "Sort",
                args: ["Line feed", false, "Numeric"]
            }
        ],
    },
    {
        name: "Sort - Numeric: equal values",
        input: "x2\nx10\nx2",
        expectedOutput: "x2\nx2\nx10",
        recipeConfig: [
            {
                op: "Sort",
                args: ["Line feed", false, "Numeric"]
            }
        ],
    },
    {
        name: "Sort - Numeric: plain numbers",
        input: "10\n9\n100\n2\n1",
        expectedOutput: "1\n2\n9\n10\n100",
        recipeConfig: [
            {
                op: "Sort",
                args: ["Line feed", false, "Numeric"]
            }
        ],
    },
    {
        name: "Sort - Numeric (hexadecimal): shared prefix, ascending input",
        input: "xA\nx1F",
        expectedOutput: "xA\nx1F",
        recipeConfig: [
            {
                op: "Sort",
                args: ["Line feed", false, "Numeric (hexadecimal)"]
            }
        ],
    },
    {
        name: "Sort - Numeric (hexadecimal): shared prefix, descending input",
        input: "x1F\nxA",
        expectedOutput: "xA\nx1F",
        recipeConfig: [
            {
                op: "Sort",
                args: ["Line feed", false, "Numeric (hexadecimal)"]
            }
        ],
    },
    {
        name: "Sort - Numeric (hexadecimal): shared prefix, reversed",
        input: "x2\nx10",
        expectedOutput: "x10\nx2",
        recipeConfig: [
            {
                op: "Sort",
                args: ["Line feed", true, "Numeric (hexadecimal)"]
            }
        ],
    },
    {
        name: "Sort - Numeric (hexadecimal): value that extends another value",
        input: "1f\n1f.1",
        expectedOutput: "1f\n1f.1",
        recipeConfig: [
            {
                op: "Sort",
                args: ["Line feed", false, "Numeric (hexadecimal)"]
            }
        ],
    },
    {
        name: "Sort - Numeric (hexadecimal): equal values",
        input: "xa\nx10\nxa",
        expectedOutput: "xa\nxa\nx10",
        recipeConfig: [
            {
                op: "Sort",
                args: ["Line feed", false, "Numeric (hexadecimal)"]
            }
        ],
    },
    {
        name: "Sort - Numeric (hexadecimal): plain hexadecimal values",
        input: "ff\n10\na\n9\n100",
        expectedOutput: "9\na\n10\nff\n100",
        recipeConfig: [
            {
                op: "Sort",
                args: ["Line feed", false, "Numeric (hexadecimal)"]
            }
        ],
    },
]);

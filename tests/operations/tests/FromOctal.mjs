/**
 * From Octal tests
 *
 * @author n1474335 [n1474335@gmail.com]
 * @copyright Crown Copyright 2026
 * @licence Apache-2.0
 */
import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "From Octal",
        input: "110 151",
        expectedOutput: "Hi",
        recipeConfig: [
            {
                op: "From Octal",
                args: ["Space"]
            },
        ],
    },
    {
        name: "From Octal with trailing delimiter",
        input: "110 151 ",
        expectedOutput: "Hi",
        recipeConfig: [
            {
                op: "From Octal",
                args: ["Space"]
            },
        ],
    },
    {
        name: "From Octal with leading delimiter",
        input: " 110 151",
        expectedOutput: "Hi",
        recipeConfig: [
            {
                op: "From Octal",
                args: ["Space"]
            },
        ],
    },
    {
        name: "From Octal with repeated delimiter",
        input: "110  151",
        expectedOutput: "Hi",
        recipeConfig: [
            {
                op: "From Octal",
                args: ["Space"]
            },
        ],
    },
]);

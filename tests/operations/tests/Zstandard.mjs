/**
 * Zstandard tests.
 *
 * @license Apache-2.0
 */
import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "Zstandard: compress",
        input: "hello hello hello",
        expectedOutput: "28b52ffd20116500003068656c6c6f200100314a11",
        recipeConfig: [
            { op: "Zstandard Compress", args: [3] },
            { op: "To Hex", args: ["None"] }
        ]
    },
    {
        name: "Zstandard: decompress",
        input: "28b52ffd20116500003068656c6c6f200100314a11",
        expectedOutput: "hello hello hello",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "Zstandard Decompress", args: [] }
        ]
    },
    {
        name: "Zstandard: empty round trip",
        input: "",
        expectedOutput: "",
        recipeConfig: [
            { op: "Zstandard Compress", args: [3] },
            { op: "Zstandard Decompress", args: [] }
        ]
    },
    {
        name: "Zstandard: invalid data",
        input: "not zstd",
        expectedOutput: "Data is not valid Zstandard.",
        recipeConfig: [
            { op: "Zstandard Decompress", args: [] }
        ]
    },
    {
        name: "Zstandard: empty decompress",
        input: "",
        expectedOutput: "Please provide an input.",
        recipeConfig: [
            { op: "Zstandard Decompress", args: [] }
        ]
    }
]);

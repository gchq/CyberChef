/**
 * Snappy tests.
 *
 * @license Apache-2.0
 */
import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "Snappy: compress",
        input: "hello hello hello",
        expectedOutput: "114068656c6c6f2068656c6c6f2068656c6c6f",
        recipeConfig: [
            { op: "Snappy Compress", args: [] },
            { op: "To Hex", args: ["None"] }
        ]
    },
    {
        name: "Snappy: decompress",
        input: "114068656c6c6f2068656c6c6f2068656c6c6f",
        expectedOutput: "hello hello hello",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "Snappy Decompress", args: [] }
        ]
    },
    {
        name: "Snappy: empty round trip",
        input: "",
        expectedOutput: "",
        recipeConfig: [
            { op: "Snappy Compress", args: [] },
            { op: "Snappy Decompress", args: [] }
        ]
    },
    {
        name: "Snappy: invalid data",
        input: "010203",
        expectedOutput: "Invalid Snappy bitstream",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "Snappy Decompress", args: [] }
        ]
    },
    {
        name: "Snappy: empty decompress",
        input: "",
        expectedOutput: "Please provide an input.",
        recipeConfig: [
            { op: "Snappy Decompress", args: [] }
        ]
    }
]);

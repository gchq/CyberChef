/**
 * Brotli tests.
 *
 * @license Apache-2.0
 */
import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "Brotli: compress",
        input: "hello hello hello",
        expectedOutput: "0b088068656c6c6f2068656c6c6f2068656c6c6f03",
        recipeConfig: [
            { op: "Brotli Compress", args: [1] },
            { op: "To Hex", args: ["None"] }
        ]
    },
    {
        name: "Brotli: decompress",
        input: "0b088068656c6c6f2068656c6c6f2068656c6c6f03",
        expectedOutput: "hello hello hello",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "Brotli Decompress", args: [] }
        ]
    },
    {
        name: "Brotli: empty round trip",
        input: "",
        expectedOutput: "",
        recipeConfig: [
            { op: "Brotli Compress", args: [5] },
            { op: "Brotli Decompress", args: [] }
        ]
    },
    {
        name: "Brotli: empty stream",
        input: "",
        expectedOutput: "3b",
        recipeConfig: [
            { op: "Brotli Compress", args: [5] },
            { op: "To Hex", args: ["None"] }
        ]
    },
    {
        name: "Brotli: invalid data",
        input: "010203",
        expectedOutput: "Data is not valid Brotli.",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "Brotli Decompress", args: [] }
        ]
    },
    {
        name: "Brotli: empty decompress",
        input: "",
        expectedOutput: "Please provide an input.",
        recipeConfig: [
            { op: "Brotli Decompress", args: [] }
        ]
    }
]);

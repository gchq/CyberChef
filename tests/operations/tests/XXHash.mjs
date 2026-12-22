/**
 * xxHash tests.
 *
 * @license Apache-2.0
 */
import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "xxHash: XXH32",
        input: "hello hello hello",
        expectedOutput: "879bcdb1",
        recipeConfig: [
            { op: "xxHash", args: ["XXH32", 0] }
        ]
    },
    {
        name: "xxHash: XXH64",
        input: "hello hello hello",
        expectedOutput: "0f26fab40c1eeda2",
        recipeConfig: [
            { op: "xxHash", args: ["XXH64", 0] }
        ]
    },
    {
        name: "xxHash: XXH32 seed",
        input: "hello hello hello",
        expectedOutput: "30290a2a",
        recipeConfig: [
            { op: "xxHash", args: ["XXH32", 1] }
        ]
    },
    {
        name: "xxHash: XXH64 seed",
        input: "hello hello hello",
        expectedOutput: "9fa48dd86445efe5",
        recipeConfig: [
            { op: "xxHash", args: ["XXH64", 1] }
        ]
    },
    {
        name: "xxHash: empty XXH32",
        input: "",
        expectedOutput: "02cc5d05",
        recipeConfig: [
            { op: "xxHash", args: ["XXH32", 0] }
        ]
    },
    {
        name: "xxHash: empty XXH64",
        input: "",
        expectedOutput: "ef46db3751d8e999",
        recipeConfig: [
            { op: "xxHash", args: ["XXH64", 0] }
        ]
    },
    {
        name: "xxHash: binary",
        input: "00ff80",
        expectedOutput: "7bbaa080",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "xxHash", args: ["XXH32", 0] }
        ]
    },
    {
        name: "xxHash: binary XXH64",
        input: "00ff80",
        expectedOutput: "432ed2376781f717",
        recipeConfig: [
            { op: "From Hex", args: ["None"] },
            { op: "xxHash", args: ["XXH64", 0] }
        ]
    }
]);

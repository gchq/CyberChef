/**
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "Convert area: perch to square yards",
        input: "1",
        expectedOutput: "30.25",
        recipeConfig: [
            {
                op: "Convert area",
                args: ["Perch (sq per)", "Square yard (sq yd)"]
            }
        ]
    },
    {
        name: "Convert area: rood to square yards",
        input: "1",
        expectedOutput: "1210",
        recipeConfig: [
            {
                op: "Convert area",
                args: ["Rood (ro)", "Square yard (sq yd)"]
            }
        ]
    }
]);

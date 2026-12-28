/**
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "Convert speed: knots to metres per second",
        input: "10",
        expectedOutput: "5.144444444444445",
        recipeConfig: [
            {
                op: "Convert speed",
                args: ["Knots (kn)", "Metres per second (m/s)"]
            }
        ]
    }
]);

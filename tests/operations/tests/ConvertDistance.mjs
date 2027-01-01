/**
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "Convert distance: fathom to feet",
        input: "1",
        expectedOutput: "6",
        recipeConfig: [
            {
                op: "Convert distance",
                args: ["Fathoms (ftm)", "Feet (ft)"]
            }
        ]
    },
    {
        name: "Convert distance: cable to nautical miles",
        input: "1",
        expectedOutput: "0.1",
        recipeConfig: [
            {
                op: "Convert distance",
                args: ["Cables", "Nautical miles"]
            }
        ]
    },
    {
        name: "Convert distance: nautical mile to metres",
        input: "1",
        expectedOutput: "1852",
        recipeConfig: [
            {
                op: "Convert distance",
                args: ["Nautical miles", "Metres (m)"]
            }
        ]
    }
]);

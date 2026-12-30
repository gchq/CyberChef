/**
 * JA4 Fingerprint GREASE signature algorithm tests.
 *
 * @author mbogdanov
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */
import TestRegister from "../../lib/TestRegister.mjs";

const GREASE_CLIENT_HELLO = "1603010202010001fe0303b2c03e7ba990ef540c316a665d4d925f8e9079ac4b15687e587dc99016e75a6c20d0b0099243c9296a0c84153ea4ada7d87ad017f4211c2ea1350b0b3cc5514d5f00205a5a130113021303c02bc02fc02cc030cca9cca8c013c014009c009d002f003501000195fafa000000000024002200001f636f6e74656e742d6175746f66696c6c2e676f6f676c65617069732e636f6d0033002b00293a3a000100001d0020fb2cd8ef3d605b96ab03119ec4f30a6e2088cb1af86c41a81feace8706068c50000d001400120a0a0403080404010503080505010806060100230000000b00020100ff01000100000a000a00083a3a001d00170018001b000302000244690005000302683200120000002d000201010010000e000c02683208687474702f312e31000500050100000000002b0007060a0a03040303001700001a1a000100001500b800000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000";

TestRegister.addTests([
    {
        name: "JA4 Fingerprint: TLS 1.3 ignores GREASE in signature_algorithms",
        input: GREASE_CLIENT_HELLO,
        expectedOutput: "t13d1516h2_8daaf6152771_e5627efa2ab1",
        recipeConfig: [
            {
                op: "JA4 Fingerprint",
                args: ["Hex", "JA4"],
            },
        ],
    },
    {
        name: "JA4 Fingerprint: TLS 1.3 Original Rendering ignores GREASE in signature_algorithms",
        input: GREASE_CLIENT_HELLO,
        expectedOutput: "t13d1516h2_acb858a92679_5276cb03a33b",
        recipeConfig: [
            {
                op: "JA4 Fingerprint",
                args: ["Hex", "JA4 Original Rendering"],
            },
        ],
    },
    {
        name: "JA4 Fingerprint: TLS 1.3 Raw omits GREASE from signature_algorithms",
        input: GREASE_CLIENT_HELLO,
        expectedOutput: "t13d1516h2_002f,0035,009c,009d,1301,1302,1303,c013,c014,c02b,c02c,c02f,c030,cca8,cca9_0005,000a,000b,000d,0012,0015,0017,001b,0023,002b,002d,0033,4469,ff01_0403,0804,0401,0503,0805,0501,0806,0601",
        recipeConfig: [
            {
                op: "JA4 Fingerprint",
                args: ["Hex", "JA4 Raw"],
            },
        ],
    },
]);

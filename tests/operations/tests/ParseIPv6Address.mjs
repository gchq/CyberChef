/**
 * Parse IPv6 address operation tests.
 *
 * @author mbogdanov
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */
import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "Parse IPv6 address: 6to4 Interface ID pads short groups",
        input: "2002:d596:2a92:1:71:53::",
        expectedOutput: "Longhand:  2002:d596:2a92:0001:0071:0053:0000:0000\nShorthand: 2002:d596:2a92:1:71:53::\n\n6to4 transition IPv6 address detected. See RFC 3056 for more details.\n6to4 prefix range: 2002::/16\n\nEncapsulated IPv4 address: 213.150.42.146\nSLA ID: 1\nInterface ID (base 16): 0071005300000000\nInterface ID (base 10): 31807028850589696",
        recipeConfig: [
            {
                op: "Parse IPv6 address",
                args: [],
            },
        ],
    },
    {
        name: "Parse IPv6 address: 6to4 Interface ID pads EUI-64 groups",
        input: "2002:836b:213c:1:2e0:18ff:fe08:4a",
        expectedOutput: "Longhand:  2002:836b:213c:0001:02e0:18ff:fe08:004a\nShorthand: 2002:836b:213c:1:2e0:18ff:fe08:4a\n\n6to4 transition IPv6 address detected. See RFC 3056 for more details.\n6to4 prefix range: 2002::/16\n\nEncapsulated IPv4 address: 131.107.33.60\nSLA ID: 1\nInterface ID (base 16): 02e018fffe08004a\nInterface ID (base 10): 207193070616707146\n\nThis IPv6 address contains a modified EUI-64 address, identified by the presence of FF:FE in the 12th and 13th octets.\nInterface identifier: 02:e0:18:ff:fe:08:00:4a\nMAC address:          00:e0:18:08:00:4a",
        recipeConfig: [
            {
                op: "Parse IPv6 address",
                args: [],
            },
        ],
    },
]);

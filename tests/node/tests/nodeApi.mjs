/* eslint no-console: 0 */

/**
 * nodeApi.js
 *
 * Test node api utilities
 *
 * @author d98762625 [d98762625@gmail.com]
 * @copyright Crown Copyright 2018
 * @license Apache-2.0
 */

import assert from "assert";
import it from "../assertionHandler.mjs";
import chef from "../../../src/node/index.mjs";
import { OperationError, ExcludedOperationError } from "../../../src/core/errors/index.mjs";
import NodeDish from "../../../src/node/NodeDish.mjs";

import { operations, toBase32, magic } from "../../../src/node/index.mjs";
import { sanitise } from "../../../src/node/apiUtils.mjs";
import NodeRecipe from "../../../src/node/NodeRecipe.mjs";
import excludedOperations from "../../../src/node/config/excludedOperations.mjs";
import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addApiTests([
    it("should have some operations", () => {
        assert(chef);
        assert(chef.toBase32);
        assert(chef.setUnion);
        assert(!chef.randomFunction);
    }),

    it("should export other functions at top level", () => {
        assert(toBase32);
    }),

    it("should be synchronous", () => {
        try {
            const result = chef.toBase32("input");
            assert.notEqual("something", result);
        } catch (e) {
            // shouldnt reach here
            assert(false);
        }

        try {
            const fail = chef.setUnion("1");
            // shouldnt get here
            assert(!fail || false);
        } catch (e) {
            assert(true);
        }
    }),

    it("should not catch Errors", () => {
        try {
            chef.setUnion("1");
            assert(false);
        } catch (e) {
            assert(e instanceof OperationError);
        }
    }),

    it("should accept arguments in object format for operations", () => {
        const result = chef.setUnion("1 2 3 4:3 4 5 6", {
            itemDelimiter: " ",
            sampleDelimiter: ":"
        });

        assert.equal(result.value, "1 2 3 4 5 6");
    }),

    it("should accept just some of the optional arguments being overriden", () => {
        const result = chef.setIntersection("1 2 3 4 5\\n\\n3 4 5", {
            itemDelimiter: " ",
        });

        assert.equal(result.value, "3 4 5");
    }),

    it("should accept no override arguments and just use the default values", () => {
        const result = chef.powerSet("1,2,3");
        assert.equal(result.value, "\n3\n2\n1\n2,3\n1,3\n1,2\n1,2,3\n");
    }),

    it("should return an object with a .to method", () => {
        const result = chef.toBase32("input");
        assert(result.to);
        assert.equal(result.to("string"), "NFXHA5LU");
    }),

    it("should return an object with a .get method", () => {
        const result = chef.toBase32("input");
        assert(result.get);
        assert.equal(result.get("string"), "NFXHA5LU");
    }),

    it("should return a NodeDish", async () => {
        const result = chef.toBase32("input");
        assert(result instanceof NodeDish);
    }),

    it("should coerce to a string as you expect", () => {
        const result = chef.fromBase32(chef.toBase32("something"));
        assert.equal(String(result), "something");
        // This kind of coercion uses toValue
        assert.equal(""+result, "NaN");
    }),

    it("should coerce to a number as you expect", () => {
        const result = chef.fromBase32(chef.toBase32("32"));
        assert.equal(3 + result, 35);
    }),

    it("toBase32: should support non-BMP Unicode alphabets", () => {
        const alphabet = "🀇🀈🀉🀊🀋🀌🀍🀎🀏🀙🀚🀛🀜🀝🀞🀟🀠🀡🀐🀑🀒🀓🀔🀕🀖🀗🀘🀀🀁🀂🀃🀅";

        const result = chef.toBase32("hello", {alphabet}).toString();

        // Should not contain replacement characters
        assert.equal(result.includes("�"), false);

        // Should contain only symbols from the alphabet
        for (const ch of Array.from(result)) {
            assert.ok(Array.from(alphabet).includes(ch));
        }

        // "hello" => 8 Base32 symbols
        assert.equal(Array.from(result).length, 8);
    }),

    it("toBase32: should omit padding for 32-character Unicode alphabets", () => {
        const alphabet = "🀇🀈🀉🀊🀋🀌🀍🀎🀏🀙🀚🀛🀜🀝🀞🀟🀠🀡🀐🀑🀒🀓🀔🀕🀖🀗🀘🀀🀁🀂🀃🀅";

        const result = chef.toBase32("hell", {alphabet}).toString();

        // Should not leak undefined from array indexing
        assert.equal(result.includes("undefined"), false);

        // Should not contain replacement characters
        assert.equal(result.includes("�"), false);

        // Unpadded Base32 output for 4-byte input should be 7 symbols
        assert.equal(Array.from(result).length, 7);
    }),

    it("chef.help: should exist", () => {
        assert(chef.help);
    }),

    it("chef.help: should describe a operation", () => {
        const result = chef.help("tripleDESDecrypt");
        assert.strictEqual(result[0].name, "Triple DES Decrypt");
        assert.strictEqual(result[0].module, "Ciphers");
        assert.strictEqual(result[0].inputType, "string");
        assert.strictEqual(result[0].outputType, "string");
        assert.strictEqual(result[0].description, "Triple DES applies DES three times to each block to increase key size.<br><br><b>Key:</b> Triple DES uses a key length of 24 bytes (192 bits).<br><br><b>IV:</b> The Initialization Vector should be 8 bytes long. If not entered, it will default to 8 null bytes.<br><br><b>Padding:</b> In CBC and ECB mode, PKCS#7 padding will be used as a default.");
        assert.strictEqual(result[0].args.length, 5);
    }),

    it("chef.help: null for invalid operation", () => {
        const result = chef.help("some invalid function name");
        assert.strictEqual(result, null);
    }),

    it("chef.help: takes a wrapped operation as input", () => {
        const result = chef.help(chef.toBase32);
        assert.strictEqual(result[0].name, "To Base32");
        assert.strictEqual(result[0].module, "Default");
    }),

    it("chef.help: returns multiple results", () => {
        const result = chef.help("base 64");
        assert.strictEqual(result.length, 14);
    }),

    it("chef.help: looks in description for matches too", () => {
        // string only in one operation's description.
        const result = chef.help("Converts a unit of data to another format.");
        assert.strictEqual(result.length, 1);
        assert.strictEqual(result[0].name, "Convert data units");
    }),

    it("chef.help: lists name matches before desc matches", () => {
        const result = chef.help("Checksum");
        assert.ok(result[0].name.includes("Checksum"));
        assert.ok(result[1].name.includes("Checksum"));
        assert.strictEqual(result[result.length - 1].name.includes("Checksum"), false);
        assert.ok(result[result.length - 1].description.includes("checksum"));
    }),

    it("chef.help: exact name match only returns one result", () => {
        const result = chef.help("MD5");
        assert.strictEqual(result.length, 1);
        assert.strictEqual(result[0].name, "MD5");
    }),

    it("chef.help: exact match ignores whitespace", () => {
        const result = chef.help("tobase64");
        assert.strictEqual(result.length, 1);
        assert.strictEqual(result[0].name, "To Base64");
    }),

    it("chef.bake: should exist", () => {
        assert(chef.bake);
    }),

    it("chef.bake: should return NodeDish", async () => {
        const result = await chef.bake("input", "to base 64");
        assert(result instanceof NodeDish);
    }),

    it("chef.bake: should take an input and an op name and perform it", async () => {
        const result = await chef.bake("some input", "to base 32");
        assert.strictEqual(result.toString(), "ONXW2ZJANFXHA5LU");
    }),

    it("chef.bake: should complain if recipe isnt a valid object", async () => {
        await assert.rejects(() => chef.bake("some input", 3264), {
            name: "TypeError",
            message: "Recipe can only contain function names or functions"
        });
    }),

    it("chef.bake: Should complain if string op is invalid", async () => {
        await assert.rejects(() => chef.bake("some input", "not a valid operation"), {
            name: "TypeError",
            message: "Couldn't find an operation with name 'not a valid operation'."
        });
    }),

    it("chef.bake: Should take an input and an operation and perform it", async () => {
        const result = await chef.bake("https://google.com/search?q=help", chef.parseURI);
        assert.strictEqual(result.toString(), "Protocol:\thttps:\nHostname:\tgoogle.com\nPath name:\t/search\nArguments:\n\tq = help\n");
    }),

    it("chef.bake: Should complain if an invalid operation is inputted", async () => {
        await assert.rejects(() => chef.bake("https://google.com/search?q=help", () => {}), {
            name: "TypeError",
            message: "Inputted function not a Chef operation."
        });
    }),

    it("chef.bake: accepts an array of operation names and performs them all in order", async () => {
        const result = await chef.bake("https://google.com/search?q=that's a complicated question", ["URL encode", "URL decode", "Parse URI"]);
        assert.strictEqual(result.toString(), "Protocol:\thttps:\nHostname:\tgoogle.com\nPath name:\t/search\nArguments:\n\tq = that's a complicated question\n");
    }),

    it("chef.bake: forgiving with operation names", async () =>{
        const result = await chef.bake("https://google.com/search?q=that's a complicated question", ["urlencode", "url decode", "parseURI"]);
        assert.strictEqual(result.toString(), "Protocol:\thttps:\nHostname:\tgoogle.com\nPath name:\t/search\nArguments:\n\tq = that's a complicated question\n");
    }),

    it("chef.bake: forgiving with operation names", async () =>{
        const result = await chef.bake("hello", ["to base 64"]);
        assert.strictEqual(result.toString(), "aGVsbG8=");
    }),

    it("chef.bake: finds operations by their display name", async () => {
        const textInt = await chef.bake("ABC", {
            op: "Text-Integer Conversion",
            args: ["Decimal"]
        });
        assert.strictEqual(textInt.toString(), "4276803");

        const jsonata = await chef.bake("{\"a\": 1}", {
            op: "Jsonata Query",
            args: ["a"]
        });
        assert.strictEqual(jsonata.toString(), "1");
    }),

    it("chef.bake: class-name lookup still works for operations with a different display name", async () => {
        const result = await chef.bake("ABC", {
            op: "TextIntegerConverter",
            args: ["Decimal"]
        });
        assert.strictEqual(result.toString(), "4276803");
    }),

    it("chef.bake: finds the reported operations by their display name", () => {
        const names = [
            "Pseudo-Random Prime Generator",
            "Public Key from Certificate",
            "Public Key from Private Key",
            "Text-Integer Conversion",
            "XPRESS LZ77+Huffman Decompress"
        ];
        for (const name of names) {
            assert.doesNotThrow(() => new NodeRecipe(name), `Could not find operation '${name}' by display name`);
        }
    }),

    it("Node API operations should all expose and resolve by their display name", () => {
        const unresolved = [];
        for (const op of operations) {
            if (op.flowControl || excludedOperations.includes(op.opName)) continue;
            if (!op.displayName) {
                unresolved.push(`missing displayName on ${op.opName}`);
                continue;
            }
            try {
                new NodeRecipe(op.displayName);
            } catch (err) {
                unresolved.push(op.displayName);
            }
        }
        assert.deepStrictEqual(unresolved, []);
    }),

    it("chef.bake: if recipe is empty array, return input as dish", async () => {
        const result = await chef.bake("some input", []);
        assert.strictEqual(result.toString(), "some input");
        assert(result instanceof NodeDish, "Result is not instance of NodeDish");
    }),

    it("chef.bake: accepts an array of operations as recipe", async () => {
        const result = await chef.bake("https://google.com/search?q=that's a complicated question", [chef.URLEncode, chef.URLDecode, chef.parseURI]);
        assert.strictEqual(result.toString(), "Protocol:\thttps:\nHostname:\tgoogle.com\nPath name:\t/search\nArguments:\n\tq = that's a complicated question\n");
    }),

    it("should complain if an invalid operation is inputted as part of array", async () => {
        await assert.rejects(() => chef.bake("something", [() => {}]), {
            name: "TypeError",
            message: "Inputted function not a Chef operation."
        });
    }),

    it("chef.bake: should take single JSON object describing op and args OBJ", async () => {
        const result = await chef.bake("some input", {
            op: chef.toHex,
            args: {
                Delimiter: "Colon"
            }
        });
        assert.strictEqual(result.toString(), "73:6f:6d:65:20:69:6e:70:75:74");
    }),

    it("chef.bake: should take single JSON object desribing op with optional args", async () => {
        const result = await chef.bake("some input", {
            op: chef.toHex,
        });
        assert.strictEqual(result.toString(), "73 6f 6d 65 20 69 6e 70 75 74");
    }),

    it("chef.bake: should take single JSON object describing op and args ARRAY", async () => {
        const result = await chef.bake("some input", {
            op: chef.toHex,
            args: ["Colon"]
        });
        assert.strictEqual(result.toString(), "73:6f:6d:65:20:69:6e:70:75:74");
    }),

    it("chef.bake: should error if op in JSON is not chef op", async () => {
        await assert.rejects(() => chef.bake("some input", {
            op: () => {},
            args: ["Colon"],
        }), {
            name: "TypeError",
            message: "Inputted function not a Chef operation."
        });
    }),

    it("chef.bake: should take multiple ops in JSON object form, some ops by string", async () => {
        const result = await chef.bake("some input", [
            {
                op: chef.toHex,
                args: ["Colon"]
            },
            {
                op: "to octal",
                args: {
                    delimiter: "Semi-colon",
                }
            }
        ]);
        assert.strictEqual(result.toString(), "67;63;72;66;146;72;66;144;72;66;65;72;62;60;72;66;71;72;66;145;72;67;60;72;67;65;72;67;64");
    }),

    it("chef.bake: should take multiple ops in JSON object form, some without args", async () => {
        const result = await chef.bake("some input", [
            {
                op: chef.toHex,
            },
            {
                op: "to octal",
                args: {
                    delimiter: "Semi-colon",
                }
            }
        ]);
        assert.strictEqual(result.toString(), "67;63;40;66;146;40;66;144;40;66;65;40;62;60;40;66;71;40;66;145;40;67;60;40;67;65;40;67;64");
    }),

    it("chef.bake: should handle op with multiple args", async () => {
        const result = await chef.bake("some input", {
            op: "to morse code",
            args: {
                formatOptions: "Dash/Dot",
                wordDelimiter: "Comma",
                letterDelimiter: "Backslash",
            }
        });
        assert.strictEqual(result.toString(), "DotDotDot\\DashDashDash\\DashDash\\Dot,DotDot\\DashDot\\DotDashDashDot\\DotDotDash\\Dash");
    }),

    it("chef.bake: should take compact JSON format from Chef Website as recipe", async () => {
        const result = await chef.bake("some input", [{"op": "To Morse Code", "args": ["Dash/Dot", "Backslash", "Comma"]}, {"op": "Hex to PEM", "args": ["SOMETHING"]}, {"op": "To Snake case", "args": [false]}]);
        assert.strictEqual(result.toString(), "begin_something_anananaaaaak_da_aaak_da_aaaaananaaaaaaan_da_aaaaaaanan_da_aaak_end_something");
    }),

    it("chef.bake: should accept Clean JSON format from Chef website as recipe", async () => {
        const result = await chef.bake("some input", [
            { "op": "To Morse Code",
                "args": ["Dash/Dot", "Backslash", "Comma"] },
            { "op": "Hex to PEM",
                "args": ["SOMETHING"] },
            { "op": "To Snake case",
                "args": [false] }
        ]);
        assert.strictEqual(result.toString(), "begin_something_anananaaaaak_da_aaak_da_aaaaananaaaaaaan_da_aaaaaaanan_da_aaak_end_something");
    }),

    it("chef.bake: should accept Clean JSON format from Chef website - args optional", async () => {
        const result = await chef.bake("some input", [
            { "op": "To Morse Code" },
            { "op": "Hex to PEM",
                "args": ["SOMETHING"] },
            { "op": "To Snake case",
                "args": [false] }
        ]);
        assert.strictEqual(result.toString(), "begin_something_aaaaaaaaaaaaaa_end_something");
    }),

    it("chef.bake: should accept operation names from Chef Website which contain forward slash", async () => {
        const result = await chef.bake("I'll have the test salmon", [
            { "op": "Find / Replace",
                "args": [{ "option": "Regex", "string": "test" }, "good", true, false, true, false]}
        ]);
        assert.strictEqual(result.toString(), "I'll have the good salmon");
    }),

    it("chef.bake: should accept operation names from Chef Website which contain a hyphen", async () => {
        const result = await chef.bake("I'll have the test salmon", [
            { "op": "Adler-32 Checksum",
                "args": [] }
        ]);
        assert.strictEqual(result.toString(), "6e4208f8");
    }),

    it("chef.bake: should accept operation names from Chef Website which contain a period", async () => {
        const result = await chef.bake("30 13 02 01 05 16 0e 41 6e 79 62 6f 64 79 20 74 68 65 72 65 3f", [
            { "op": "Parse ASN.1 hex string",
                "args": [0, 32] }
        ]);
        assert.strictEqual(result.toString(), `SEQUENCE\n  INTEGER 05\n  IA5String 'Anybody there?'\n`);
    }),

    it("Excluded operations: throw a sensible error when you try and call one", () => {
        try {
            chef.fork();
        } catch (e) {
            assert.strictEqual(e.type, "ExcludedOperationError");
            assert.strictEqual(e.message, "Sorry, the Fork operation is not available in the Node.js version of CyberChef.");
        }
    }),

    it("chef.bake: cannot accept flowControl operations in recipe", async () => {
        await assert.rejects(() => chef.bake("some input", "magic"), {
            name: "TypeError",
            message: "flowControl operations like Magic are not currently allowed in recipes for chef.bake in the Node API"
        });
        await assert.rejects(() => chef.bake("some input", magic), {
            name: "TypeError",
            message: "flowControl operations like Magic are not currently allowed in recipes for chef.bake in the Node API"
        });
        await assert.rejects(() => chef.bake("some input", ["to base 64", "magic"]), {
            name: "TypeError",
            message: "flowControl operations like Magic are not currently allowed in recipes for chef.bake in the Node API"
        });
    }),

    it("Excluded operations: throw a sensible error when you try and call one", () => {
        assert.throws(chef.fork,
            (err) => {
                assert(err instanceof ExcludedOperationError);
                assert.deepEqual(err.message, "Sorry, the Fork operation is not available in the Node.js version of CyberChef.");
                return true;
            },
            "Unexpected error type"
        );
        assert.throws(chef.javaScriptBeautify,
            (err) => {
                assert(err instanceof ExcludedOperationError);
                assert.deepEqual(err.message, "Sorry, the JavaScriptBeautify operation is not available in the Node.js version of CyberChef.");
                return true;
            },
            "Unexpected error type"
        );
    }),

    it("Operation arguments: should be accessible from operation object if op has array arg", () => {
        assert.ok(chef.toCharcode.args);
        assert.deepEqual(chef.unzip.args, {
            password: {
                type: "binaryString",
                value: "",
            },
            verifyResult: {
                type: "boolean",
                value: false,
            }
        });
    }),

    it("Operation arguments: should have key for each argument in operation", () => {
        assert.ok(chef.convertDistance.args.inputUnits);
        assert.ok(chef.convertDistance.args.outputUnits);

        assert.strictEqual(chef.bitShiftRight.args.amount.type, "number");
        assert.strictEqual(chef.bitShiftRight.args.amount.value, 1);
        assert.strictEqual(chef.bitShiftRight.args.type.type, "option");
        assert.ok(Array.isArray(chef.bitShiftRight.args.type.options));

    }),

    it("Operation arguments: should list all options excluding subheadings", () => {
        // First element (subheading) removed
        assert.equal(chef.convertDistance.args.inputUnits.options[0], "Nanometres (nm)");
        assert.equal(chef.defangURL.args.process.options[1], "Only full URLs");
    }),

    it("Node API operations should all have unique sanitised opNames", () => {
        const seen = new Map();
        const duplicates = [];

        for (const op of operations) {
            const key = sanitise(op.opName);
            if (seen.has(key)) {
                duplicates.push([seen.get(key), op.opName]);
            } else {
                seen.set(key, op.opName);
            }
        }

        assert.deepStrictEqual(duplicates, []);
    }),

    it("chef.help and chef.bake: JWK to PEM and PEM to JWK resolve distinctly by name", async () => {
        const jwk = JSON.stringify({
            kty: "EC",
            crv: "P-256",
            x: "DUc8A0EDNKoCYIPWMHz1yUzqE5mJgusgcAE8H6810fk",
            y: "CfGZkzYggmurC4Edrw9VTYdnYoq1oCjx-D1TCmr-Xuk"
        });
        const pem = [
            "-----BEGIN PUBLIC KEY-----",
            "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEDUc8A0EDNKoCYIPWMHz1yUzqE5mJ",
            "gusgcAE8H6810fkJ8ZmTNiCCa6sLgR2vD1VNh2diirWgKPH4PVMKav5e6Q==",
            "-----END PUBLIC KEY-----"
        ].join("\n");

        assert.strictEqual(chef.JWKToPem.opName, "JWKToPem");
        assert.strictEqual(chef.PEMToJWK.opName, "PEMToJWK");
        assert.strictEqual(chef.help(chef.JWKToPem)[0].name, "JWK to PEM");
        assert.strictEqual(chef.help(chef.PEMToJWK)[0].name, "PEM to JWK");

        const pemByDisplayName = await chef.bake(jwk, "JWK to PEM");
        assert.strictEqual(pemByDisplayName.toString().replace(/\r\n/g, "\n").trim(), pem);

        const pemByOpName = await chef.bake(jwk, "JWKToPem");
        assert.strictEqual(pemByOpName.toString().replace(/\r\n/g, "\n").trim(), pem);

        const jwkByDisplayName = await chef.bake(pem, "PEM to JWK");
        assert.deepStrictEqual(JSON.parse(jwkByDisplayName.toString()), JSON.parse(jwk));
    }),

    it("Operation arguments: should throw TypeError for unknown argument name", () => {
        assert.throws(
            () => chef.ROT13("abc", { shift: 3 }),
            {
                name: "TypeError",
                message: 'Unknown argument "shift" for ROT13. Valid arguments: rotateLowerCaseChars, rotateUpperCaseChars, rotateNumbers, amount'
            }
        );

        assert.throws(
            () => chef.ROT13("abc", { amuont: 3 }),
            {
                name: "TypeError",
                message: 'Unknown argument "amuont" for ROT13. Valid arguments: rotateLowerCaseChars, rotateUpperCaseChars, rotateNumbers, amount'
            }
        );

        // Case- and space-insensitive matching for valid argument names still works
        assert.strictEqual(chef.ROT13("abc", { Amount: 3 }).toString(), "def");
        assert.strictEqual(chef.ROT13("abc", { "Rotate lower case chars": false, amount: 3 }).toString(), "abc");
    }),

    it("chef.bake: should reject when an operation receives an unknown argument name", async () => {
        await assert.rejects(
            () => chef.bake("abc", { op: "ROT13", args: { shift: 3 } }),
            {
                name: "TypeError",
                message: 'Unknown argument "shift" for ROT13. Valid arguments: rotateLowerCaseChars, rotateUpperCaseChars, rotateNumbers, amount'
            }
        );
    }),

    it("Operation arguments: should throw TypeError for unmatched punctuation-bearing names like scrypt iterations", () => {
        const salt = { string: "saltsalt", option: "UTF8" };
        assert.throws(
            () => chef.scrypt("password", { salt, iterations: 16 }),
            {
                name: "TypeError",
                message: 'Unknown argument "iterations" for Scrypt. Valid arguments: salt, iterations(n), memoryFactor(r), parallelizationFactor(p), keyLength'
            }
        );

        const valid = chef.scrypt("password", { salt, "iterations(N)": 16 });
        assert.strictEqual(valid.toString().length, 128);
    }),

    it("Operation arguments: should reject async operations with unknown argument names", async () => {
        await assert.rejects(
            () => chef.bcrypt("password", { cost: 4 }),
            {
                name: "TypeError",
                message: 'Unknown argument "cost" for Bcrypt. Valid arguments: rounds'
            }
        );
    }),

    it("Operation arguments: should throw TypeError for unknown argument on zero-argument operation", () => {
        assert.throws(
            () => chef.MD5("abc", { rounds: 10 }),
            {
                name: "TypeError",
                message: 'Unknown argument "rounds" for MD5. This operation takes no arguments.'
            }
        );

        // Empty object and omitted args remain valid for zero-argument operations
        assert.strictEqual(chef.MD5("abc", {}).toString(), chef.MD5("abc").toString());
    }),

    it("Operation arguments: should deduplicate repeated argument names in error message", () => {
        assert.throws(
            () => chef.SHA2("abc", { bogus: 1 }),
            {
                name: "TypeError",
                message: 'Unknown argument "bogus" for SHA2. Valid arguments: size, rounds'
            }
        );
    }),

    it("Operation arguments: should throw TypeError for non-plain-object, non-array arguments", () => {
        for (const badArgs of [3, 0, "shift", "", false, new Map([["amount", 3]]), /amount/]) {
            assert.throws(
                () => chef.ROT13("abc", badArgs),
                {
                    name: "TypeError",
                    message: "Invalid arguments for ROT13: expected an object or array."
                }
            );
        }

        const nullProtoArgs = Object.assign(Object.create(null), { amount: 3 });
        assert.strictEqual(chef.ROT13("abc", nullProtoArgs).toString(), "def");
    }),

    it("chef.bake: should reject falsy invalid args and accept null/undefined", async () => {
        for (const badArgs of [0, "", false]) {
            await assert.rejects(
                () => chef.bake("abc", { op: "ROT13", args: badArgs }),
                {
                    name: "TypeError",
                    message: "Invalid arguments for ROT13: expected an object or array."
                }
            );
        }

        assert.strictEqual((await chef.bake("abc", { op: "ROT13", args: null })).toString(), "nop");
        assert.strictEqual((await chef.bake("abc", { op: "ROT13", args: undefined })).toString(), "nop");
    }),

    it("Operation arguments: should throw TypeError for duplicate normalized argument names", () => {
        assert.throws(
            () => chef.ROT13("abc", { amount: 3, Amount: 5 }),
            {
                name: "TypeError",
                message: 'Duplicate argument "Amount" for ROT13.'
            }
        );

        assert.throws(
            () => chef.ADD("abc", { key: { string: "secret", option: "UTF8" }, Key: "41" }),
            {
                name: "TypeError",
                message: 'Duplicate argument "Key" for ADD.'
            }
        );
    }),

]);

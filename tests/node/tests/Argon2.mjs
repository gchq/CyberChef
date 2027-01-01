/**
 * Argon2 Node API tests.
 *
 * @author Jose Toledo [jtoledo3970@users.noreply.github.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import assert from "assert";
import { execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

import TestRegister from "../../lib/TestRegister.mjs";
import it from "../assertionHandler.mjs";
import chef, { OperationError } from "../../../src/node/index.mjs";

const execFileAsync = promisify(execFile);
const SUBPROCESS_TIMEOUT_MS = 30000;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const nodeIndexUrl = pathToFileURL(path.resolve(__dirname, "../../../src/node/index.mjs")).href;

const EXPECTED_HEX_HASH = "a8b9a5e5c6ea1403ba63154786b4811cfd1459dc6b23190d70cf1a317ddb9735";
const EXPECTED_ENCODED_HASH = "$argon2id$v=19$m=4096,t=3,p=1$c29tZXNhbHQ$qLml5cbqFAO6YxVHhrSBHP0UWdxrIxkNcM8aMX3blzU";
const EXPECTED_ARGON2I_ENCODED = "$argon2i$v=19$m=4096,t=3,p=1$c29tZXNhbHQ$s43my9eBljQADuF/LWCG8vGqwAJzOorKQ0Yog8jFvbw";
const EXPECTED_ARGON2D_HEX = "dbe242a10b58ff6c79174541f691153f7c41360b963f54f6e548b43ed66e93ca";
const EXPECTED_V16_ENCODED = "$argon2id$v=16$m=64,t=2,p=1$c29tZXNhbHQ$4nDCgqqi/MYvPUrUq8ZfVUrFto43iXYW7ryycatUzoI";
const EXPECTED_V16_LEGACY_ENCODED = "$argon2id$m=64,t=2,p=1$c29tZXNhbHQ$4nDCgqqi/MYvPUrUq8ZfVUrFto43iXYW7ryycatUzoI";

TestRegister.addApiTests([
    it("Argon2: computes expected hashes across variants and formats via Node API (#3018)", async () => {
        const originalFetch = globalThis.fetch;

        const hexOut = await chef.argon2("password", [
            { string: "somesalt", option: "UTF8" },
            3,
            4096,
            1,
            32,
            "Argon2id",
            "Hex hash"
        ]);
        assert.strictEqual(String(hexOut), EXPECTED_HEX_HASH);
        assert.strictEqual(globalThis.fetch, originalFetch);

        const encodedOut = await chef.argon2("password", {
            salt: { string: "somesalt", option: "UTF8" },
            iterations: 3,
            "memory(KiB)": 4096,
            parallelism: 1,
            "hashLength(bytes)": 32,
            type: "Argon2id",
            outputFormat: "Encoded hash"
        });
        assert.strictEqual(String(encodedOut), EXPECTED_ENCODED_HASH);

        const argon2iOut = await chef.argon2("argon2password", [
            { string: "somesalt", option: "UTF8" },
            3,
            4096,
            1,
            32,
            "Argon2i",
            "Encoded hash"
        ]);
        assert.strictEqual(String(argon2iOut), EXPECTED_ARGON2I_ENCODED);

        const argon2dOut = await chef.argon2("password", [
            { string: "somesalt", option: "UTF8" },
            3,
            4096,
            1,
            32,
            "Argon2d",
            "Hex hash"
        ]);
        assert.strictEqual(String(argon2dOut), EXPECTED_ARGON2D_HEX);

        const rawOut = await chef.argon2("password", [
            { string: "somesalt", option: "UTF8" },
            3,
            4096,
            1,
            32,
            "Argon2id",
            "Raw hash"
        ]);
        assert.strictEqual(
            Buffer.from(String(rawOut), "latin1").toString("hex"),
            EXPECTED_HEX_HASH
        );
    }),

    it("Argon2: rejects invalid parameters with OperationError", async () => {
        await assert.rejects(
            () => chef.argon2("password", [
                { string: "short", option: "UTF8" },
                3,
                4096,
                1,
                32,
                "Argon2id",
                "Hex hash"
            ]),
            (err) => err instanceof OperationError
        );

        await assert.rejects(
            () => chef.argon2("password", [
                { string: "somesalt", option: "UTF8" },
                0,
                4096,
                1,
                32,
                "Argon2id",
                "Hex hash"
            ]),
            (err) => err instanceof OperationError
        );
    }),

    it("Argon2 compare: verifies matching, v=16, tampered, and malformed hashes (#3018)", async () => {
        assert.strictEqual(String(await chef.argon2Compare("password", [EXPECTED_ENCODED_HASH])), "Match: password");
        assert.strictEqual(String(await chef.argon2Compare("password", [EXPECTED_V16_ENCODED])), "Match: password");
        assert.strictEqual(String(await chef.argon2Compare("password", [EXPECTED_V16_LEGACY_ENCODED])), "Match: password");
        assert.strictEqual(String(await chef.argon2Compare("wrongpassword", [EXPECTED_ENCODED_HASH])), "No match");

        const bakedOut = await chef.bake("password", {
            op: "Argon2 compare",
            args: [EXPECTED_ENCODED_HASH]
        });
        assert.strictEqual(String(bakedOut), "Match: password");

        const invalidHashes = [
            "",
            "not-a-hash",
            // Valid-base64 tampered digest ('U' -> 'Y' flips a real digest bit)
            "$argon2id$v=19$m=4096,t=3,p=1$c29tZXNhbHQ$qLml5cbqFAO6YxVHhrSBHP0UWdxrIxkNcM8aMX3blzY",
            // Non-canonical trailing base64 bit ('U' -> 'V')
            "$argon2id$v=19$m=4096,t=3,p=1$c29tZXNhbHQ$qLml5cbqFAO6YxVHhrSBHP0UWdxrIxkNcM8aMX3blzV",
            "$argon2x$v=19$m=4096,t=3,p=1$c29tZXNhbHQ$qLml5cbqFAO6YxVHhrSBHP0UWdxrIxkNcM8aMX3blzU",
            "$argon2id$v=99$m=4096,t=3,p=1$c29tZXNhbHQ$qLml5cbqFAO6YxVHhrSBHP0UWdxrIxkNcM8aMX3blzU",
            "$argon2id$v=19$m=4096,t=3,p=1$c29tZXNhbHQ=$qLml5cbqFAO6YxVHhrSBHP0UWdxrIxkNcM8aMX3blzU=",
            "$argon2id$v=19$m=4294967295,t=3,p=1$c29tZXNhbHQ$qLml5cbqFAO6YxVHhrSBHP0UWdxrIxkNcM8aMX3blzU"
        ];

        for (const badHash of invalidHashes) {
            assert.strictEqual(String(await chef.argon2Compare("password", [badHash])), "No match");
        }
    }),

    it("Argon2 compare: cold-start in a fresh Node process does not abort or attach process error handlers (#3018)", async () => {
        const script = [
            `const { default: chef } = await import(${JSON.stringify(nodeIndexUrl)});`,
            "const uncaughtBefore = process.listenerCount('uncaughtException');",
            "const unhandledBefore = process.listenerCount('unhandledRejection');",
            `const res = await chef.argon2Compare("password", [${JSON.stringify(EXPECTED_ENCODED_HASH)}]);`,
            "if (process.listenerCount('uncaughtException') !== uncaughtBefore) throw new Error('uncaughtException listener added');",
            "if (process.listenerCount('unhandledRejection') !== unhandledBefore) throw new Error('unhandledRejection listener added');",
            "process.stdout.write(String(res));"
        ].join("\n");

        const { stdout } = await execFileAsync(
            process.execPath,
            ["--no-warnings", "--no-deprecation", "--input-type=module", "-e", script],
            { encoding: "utf8", timeout: SUBPROCESS_TIMEOUT_MS }
        );
        assert.strictEqual(stdout, "Match: password");
    }),

    it("Argon2: works on cold start with locked-down globalThis.fetch and attaches no process error handlers (#3018)", async () => {
        const script = [
            "Object.defineProperty(globalThis, 'fetch', {",
            "    value: () => { throw new Error('fetch should not be called'); },",
            "    writable: false,",
            "    enumerable: true,",
            "    configurable: false",
            "});",
            `const { default: chef } = await import(${JSON.stringify(nodeIndexUrl)});`,
            "const uncaughtBefore = process.listenerCount('uncaughtException');",
            "const unhandledBefore = process.listenerCount('unhandledRejection');",
            `const out = await chef.argon2("password", [{ string: "somesalt", option: "UTF8" }, 3, 4096, 1, 32, "Argon2id", "Hex hash"]);`,
            "if (process.listenerCount('uncaughtException') !== uncaughtBefore) throw new Error('uncaughtException listener added');",
            "if (process.listenerCount('unhandledRejection') !== unhandledBefore) throw new Error('unhandledRejection listener added');",
            "process.stdout.write(String(out));"
        ].join("\n");

        const { stdout } = await execFileAsync(
            process.execPath,
            ["--no-warnings", "--no-deprecation", "--input-type=module", "-e", script],
            { encoding: "utf8", timeout: SUBPROCESS_TIMEOUT_MS }
        );
        assert.strictEqual(stdout, EXPECTED_HEX_HASH);
    })
]);

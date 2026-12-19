import TestRegister from "../../lib/TestRegister.mjs";
import {analyzeBytes, matchCribBytes, redactRecipeArguments} from "../../../src/core/webmcpEvidence.mjs";
import it from "../assertionHandler.mjs";
import assert from "assert";
import Chef from "../../../src/core/Chef.mjs";
import {gzipSync} from "node:zlib";
import {boundedGunzip, runExperiment} from "../../../src/core/webmcpExperiment.mjs";
import {MAX_INPUT, MAX_OUTPUT} from "../../../src/core/webmcpContract.mjs";
import {WorkspaceSnapshot} from "../../../src/web/webmcpWorkspace.mjs";
import {CallLifetime, RetainedResults} from "../../../src/web/webmcpLifetime.mjs";
import {matchesSchema, recipeSchema, cribSchema} from "../../../src/web/webmcpSchemas.mjs";

const fixture = "58636c4b516b4a43516b4a4355656b55694935706959304f444d2b4e44685077454c4332535a4633636e4d516b424d496a6f39746a326b5438484232634a527863356354434778766141695043657847614568504e42506f52304b546e7a466365304a4351673d3d";

TestRegister.addApiTests([
    it("WebMCP: matches UTF-8 cribs using byte offsets", () => {
        const bytes = new TextEncoder().encode("🧪 invoice_id");
        assert.deepStrictEqual(matchCribBytes(bytes, {type: "utf8", value: "invoice_id"}), {
            evaluated: true, stage: "final", offset: 5, length: 10, matched: true
        });
    }),
    it("WebMCP: matches hex cribs at a specified offset", () => {
        assert.strictEqual(matchCribBytes(new Uint8Array([0, 0x42, 0xff]), {type: "hex", value: "42ff", offset: 1}).matched, true);
    }),
    it("WebMCP: reports absent cribs as evaluated non-matches", () => {
        assert.strictEqual(matchCribBytes(new Uint8Array([1, 2]), {type: "hex", value: "03"}).matched, false);
    }),
    it("WebMCP: rejects invalid offsets and malformed hex", () => {
        assert.throws(() => matchCribBytes(new Uint8Array([1]), {type: "hex", value: "0"}));
        assert.strictEqual(matchCribBytes(new Uint8Array([1]), {type: "hex", value: "01", offset: 2}).matched, false);
    }),
    it("WebMCP: calculates entropy and UTF-8 validity from raw bytes", () => {
        assert.deepStrictEqual(analyzeBytes(new Uint8Array([0, 0, 255])), {
            byteLength: 3,
            entropy: 0.9182958340544896,
            entropySampleSize: 3,
            validUtf8: false,
            signature: "0000ff"
        });
    }),
    it("WebMCP: redacts recipe values in metadata-only snapshots", () => {
        assert.deepStrictEqual(redactRecipeArguments([{op: "XOR", args: ["sensitive"], disabled: true}]), [
            {op: "XOR", argumentCount: 1, args: "redacted", disabled: true, breakpoint: undefined}
        ]);
    }),
    it("WebMCP: reverses the synthetic gzip, XOR, Base64, and hex fixture", async () => {
        const recipe = [
            {op: "From Hex", args: ["None"]},
            {op: "From Base64", args: ["A-Za-z0-9+/=", true, false]},
            {op: "XOR", args: [{option: "Hex", string: "42"}, "Standard", false]},
            {op: "Gunzip", args: []}
        ];
        const chef = new Chef();
        assert.strictEqual(await chef.validateRecipe(recipe), true);
        const stages = [];
        const response = await chef.bake(new TextEncoder().encode(fixture).buffer, recipe, {
            onStage: (step, dish) => stages.push({step, bytes: new Uint8Array(dish.value)})
        });
        assert.strictEqual(response.error, false);
        assert.strictEqual(new TextDecoder().decode(response.dish.value), "{\"invoice_id\":\"INV-042\",\"amount\":123.45,\"currency\":\"USD\"}");
        assert.strictEqual(stages.length, 4);
        assert.strictEqual(matchCribBytes(stages[0].bytes, {type: "utf8", value: "Xcl"}).matched, true);
        assert.strictEqual(matchCribBytes(stages[2].bytes, {type: "hex", value: "1f8b08"}).matched, true);
    }),
    it("WebMCP: reports native byte arrays as stage and final evidence", async () => {
        const recipe = [{op: "XOR", args: [{option: "Hex", string: "00"}, "Standard", false]}];
        const result = await runExperiment({
            input: Uint8Array.of(0xff, 0x1f, 0x8b, 0x08).buffer,
            recipe,
            crib: {type: "hex", value: "1f8b08", offset: 1, stage: 0}
        });
        assert.strictEqual(result.status, "success");
        assert.deepStrictEqual([...new Uint8Array(result.output)], [255, 31, 139, 8]);
        assert.strictEqual(result.stages[0].signature, "ff1f8b08");
        assert.strictEqual(result.evidence.validUtf8, false);
        assert.deepStrictEqual(result.crib, {evaluated: true, stage: 0, offset: 1, length: 3, matched: true});
    }),
    it("WebMCP: validates nested recipe and crib arguments", () => {
        assert.strictEqual(matchesSchema(recipeSchema, [{op: "To Hex", args: [], breakpoint: true}]), true);
        assert.strictEqual(matchesSchema(recipeSchema, [{op: "To Hex", args: [null]}]), false);
        assert.strictEqual(matchesSchema(recipeSchema, [{op: "To Hex", args: [], extra: true}]), false);
        assert.strictEqual(matchesSchema(cribSchema, {type: "hex", value: "0a", offset: -1}), false);
        assert.strictEqual(matchesSchema(cribSchema, {type: "hex", value: "a"}), false);
        assert.strictEqual(matchesSchema(cribSchema, null), false);
    }),
    it("WebMCP: bounds input and streaming decompression at their byte limits", async () => {
        const input = new ArrayBuffer(MAX_INPUT);
        const result = await runExperiment({input, recipe: []});
        assert.strictEqual(result.status, "success");
        assert.strictEqual(result.output.byteLength, MAX_INPUT);
        assert.strictEqual((await runExperiment({input: new ArrayBuffer(MAX_INPUT + 1), recipe: []})).status, "resource-limit");
        const gzip = size => Uint8Array.from(gzipSync(Buffer.alloc(size))).buffer;
        assert.strictEqual((await boundedGunzip(gzip(MAX_OUTPUT))).byteLength, MAX_OUTPUT);
        await assert.rejects(boundedGunzip(gzip(MAX_OUTPUT + 1)), {status: "resource-limit"});
    }),
    it("WebMCP: expires a call waiting for a response", async () => {
        const call = new CallLifetime([], 5);
        try {
            await assert.rejects(call.wait(new Promise(() => {})), {status: "timeout"});
        } finally {
            call.close();
        }
    }),
    it("WebMCP: rejects a snapshot if its active tab changes during the read", async () => {
        let active = 1;
        let finishRead;
        const workspace = new WorkspaceSnapshot(() => active, id => new Promise(resolve => {
            assert.strictEqual(id, 1);
            finishRead = resolve;
        }));
        const call = new CallLifetime([]);
        try {
            const snapshot = workspace.read(0, call, 256, true);
            active = 2;
            finishRead({buffer: new ArrayBuffer(0), size: 0});
            await assert.rejects(snapshot, {status: "stale-revision"});
        } finally {
            call.close();
        }
    }),
    it("WebMCP: evicts the oldest results by count and total bytes", () => {
        const results = new RetainedResults();
        const oldest = results.add({output: new ArrayBuffer(0)});
        for (let i = 0; i < 64; i++) results.add({output: new ArrayBuffer(0)});
        assert.strictEqual(results.entries.size, 64);
        assert.strictEqual(results.get(oldest), undefined);
        const large = results.add({output: new ArrayBuffer(MAX_OUTPUT)});
        const next = results.add({output: new ArrayBuffer(MAX_OUTPUT)});
        assert.strictEqual(results.size, 2 * MAX_OUTPUT);
        results.add({output: new ArrayBuffer(1)});
        assert.strictEqual(results.get(large), undefined);
        assert.strictEqual(results.get(next).output.byteLength, MAX_OUTPUT);
        results.clear();
        assert.strictEqual(results.size, 0);
    }),
    it("WebMCP: rejects invalid native ingredient values", async () => {
        await assert.rejects(new Chef().validateRecipe([{op: "From Hex", args: ["invalid"]}]));
    })
]);

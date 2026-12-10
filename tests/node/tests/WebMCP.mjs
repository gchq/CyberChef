import TestRegister from "../../lib/TestRegister.mjs";
import {analyzeBytes, matchCribBytes, redactRecipeArguments} from "../../../src/web/webmcpUtils.mjs";
import it from "../assertionHandler.mjs";
import assert from "assert";
import Chef from "../../../src/core/Chef.mjs";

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
    it("WebMCP: rejects invalid native ingredient values", async () => {
        await assert.rejects(new Chef().validateRecipe([{op: "From Hex", args: ["invalid"]}]));
    })
]);

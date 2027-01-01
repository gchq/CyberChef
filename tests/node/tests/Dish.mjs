import TestRegister from "../../lib/TestRegister.mjs";
import Dish from "../../../src/core/Dish.mjs";
import it from "../../node/assertionHandler.mjs";
import assert from "assert";

TestRegister.addApiTests([
    it("Dish - presentAs: should exist", () => {
        const dish = new Dish();
        assert(dish.presentAs);
    }),

    it("Disk - should not error on serialized BigNumber (0)", () => {
        const dish = new Dish({ s: 1, e: 0, c: [0] }, Dish.BIG_NUMBER);
        assert.strictEqual(dish.value.toString(), "0");
    }),

    it("Dish - should not error on serialized BigNumber (1)", () => {
        const dish = new Dish({ c: [1], e: 0, s: 1 }, Dish.BIG_NUMBER);
        assert.strictEqual(dish.value.toString(), "1");
    }),

    it("Dish - should not error on serialized BigNumber (-100)", () => {
        const dish = new Dish({ s: -1, e: 2, c: [100] }, Dish.BIG_NUMBER);
        assert.strictEqual(dish.value.toString(), "-100");
    }),

    it("Dish - should not error on serialized BigNumber (NaN)", () => {
        const dish = new Dish({ s: null, e: null, c: null }, Dish.BIG_NUMBER);
        assert.strictEqual(dish.value.toString(), "NaN");
    }),

    it("Dish - List<File> toArrayBuffer in browser mode returns a transferable ArrayBuffer", async () => {
        const origVersions = Object.getOwnPropertyDescriptor(process, "versions");
        const origFileReader = globalThis.FileReader;
        const makeBrowserFile = (content, name) => {
            const file = new File([content], name);
            if (typeof file.slice !== "function") {
                file.slice = (start, end) => file.data.subarray(start, end);
            }
            return file;
        };

        try {
            Object.defineProperty(process, "versions", { value: {}, configurable: true });
            globalThis.FileReader = function() {
                this.readAsArrayBuffer = chunk => {
                    Promise.resolve(typeof chunk.arrayBuffer === "function" ?
                        chunk.arrayBuffer() :
                        chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength)
                    ).then(buf => {
                        this.result = buf;
                        this.onload({ target: this });
                    });
                };
            };

            const dish = new Dish([
                makeBrowserFile("hello ", "a.txt"),
                makeBrowserFile("world", "b.txt")
            ], Dish.LIST_FILE);
            const result = await dish.get(Dish.ARRAY_BUFFER);

            assert.ok(result instanceof ArrayBuffer);
            assert.strictEqual(dish.valid(), true);
            assert.strictEqual(Buffer.from(result).toString(), "hello world");

            const channel = new MessageChannel();
            try {
                channel.port1.postMessage(result, [result]);
            } finally {
                channel.port1.close();
                channel.port2.close();
            }

            const emptyDish = new Dish([], Dish.LIST_FILE);
            const emptyResult = await emptyDish.get(Dish.ARRAY_BUFFER);
            assert.ok(emptyResult instanceof ArrayBuffer);
            assert.strictEqual(emptyResult.byteLength, 0);
            assert.strictEqual(emptyDish.valid(), true);
        } finally {
            Object.defineProperty(process, "versions", origVersions);
            if (origFileReader === undefined) {
                delete globalThis.FileReader;
            } else {
                globalThis.FileReader = origFileReader;
            }
        }
    }),
]);

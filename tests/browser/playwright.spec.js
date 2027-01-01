"use strict";

const {test, expect} = require("@playwright/test");
const {stripVTControlCharacters} = require("node:util");
const PlaywrightClient = require("./playwrightClient");
const {expectOutput} = require("./browserUtils");

const suites = [
    ["Application", require("./00_app.js")],
    ["Input and output", require("./01_io.js")],
    ["Operations", require("./02_ops.js")],
    ["Recipe loading", require("./03_recipe_load.js")],
    ["Drag and drop", require("./04_dragdrop.js")]
];

/**
 * Runs one of the existing suite-level hooks and drains its queued browser commands.
 *
 * @param {PlaywrightClient} client - The browser client for the current page
 * @param {Function} hook - The legacy suite hook to run
 */
async function runHook(client, hook) {
    if (hook) {
        await hook(client);
        await client.flush();
    }
}

test.describe("Output assertion diagnostics", () => {
    test.beforeEach(async ({page}) => {
        await page.evaluate(() => {
            window.outputValue = "initial output";
            window.app = {
                manager: {
                    output: {
                        outputEditorView: {
                            state: {doc: {toString: () => window.outputValue}}
                        }
                    }
                }
            };
        });
    });

    test("reports the expected and latest actual string", async ({page}) => {
        const client = new PlaywrightClient(page);
        await page.evaluate(() => {
            setTimeout(() => {
                window.outputValue = "actual output";
            }, 50);
        });
        expectOutput(client, "expected output", true, 500);
        const error = await client.flush().catch(err => err);
        expect(error).toBeInstanceOf(Error);
        expect(stripVTControlCharacters(error.message)).toMatch(/Expected: "expected output"[\s\S]*Received: "actual output"/);
    });

    test("reports the expected pattern and actual output", async ({page}) => {
        const client = new PlaywrightClient(page);
        expectOutput(client, /wanted-\d+/, true, 200);
        const error = await client.flush().catch(err => err);
        expect(error).toBeInstanceOf(Error);
        expect(stripVTControlCharacters(error.message)).toMatch(/Expected pattern: \/wanted-\\d\+\/[\s\S]*Received string:\s+"initial output"/);
    });

    test("waits for the expected output", async ({page}) => {
        const client = new PlaywrightClient(page);
        await page.evaluate(() => {
            setTimeout(() => {
                window.outputValue = "expected output";
            }, 50);
        });
        expectOutput(client, "expected output", true, 1000);
        await client.flush();
    });
});

for (const [suiteName, suite] of suites) {
    test.describe(suiteName, () => {
        let client;

        test.beforeEach(async ({page}, testInfo) => {
            client = new PlaywrightClient(page, testInfo.project.use.baseURL);
            client.launchUrl = testInfo.project.use.baseURL;
            await runHook(client, suite.before);
        });

        test.afterEach(async () => {
            let hookError;
            try {
                await runHook(client, suite.afterEach);
            } catch (error) {
                hookError = error;
            }

            try {
                await runHook(client, suite.after);
            } catch (error) {
                hookError ||= error;
            }
            if (hookError) throw hookError;
        });

        for (const [name, run] of Object.entries(suite)) {
            if (["before", "after", "beforeEach", "afterEach"].includes(name)) continue;

            test(name, async () => {
                const result = run(client);
                if (result && typeof result.then === "function") {
                    await result;
                }
                await client.flush();
            });
        }

    });
}

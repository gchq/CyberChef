/**
 * Run with Nightwatch and WebMCP-enabled Chrome for Testing 160 or later.
 *
 * @license Apache-2.0
 */

const {readFileSync} = require("node:fs");
const fixture = readFileSync(require.resolve("./encoded.txt"), "utf8").trim();
const expected = JSON.stringify(JSON.parse(readFileSync(require.resolve("./expected.json"), "utf8")));

module.exports = {
    "Native WebMCP cancellation, evidence and recipe round trip": browser => {
        browser.url(browser.launchUrl).waitForElementNotPresent("#loader-wrapper", 20000);
        browser.executeAsync((input, expectedOutput, done) => {
            (async () => {
                const context = document.modelContext;
                const app = window.app;
                const setAccess = mode => document.getElementById("webmcp-" + mode).click();
                const expect = (condition, message) => {
                    if (!condition) throw new Error(message);
                };
                const until = async (predicate, description) => {
                    const deadline = performance.now() + 5000;
                    while (performance.now() < deadline) {
                        if (await predicate()) return;
                        await new Promise(resolve => setTimeout(resolve, 20));
                    }
                    throw new Error("Timed out waiting for " + description);
                };
                expect((await context.getTools()).length === 0, "Tools exposed before opt-in");
                setAccess("metadata");
                await until(async () => (await context.getTools()).length === 6, "tool registration");
                const tools = await context.getTools();
                const invoke = (name, args, options) =>
                    context.executeTool(tools.find(tool => tool.name === "cyberchef_" + name), args, options);
                const call = async (name, args={}) => JSON.parse(await invoke(name, args));
                expect((await call("inspect_result", {resultId: "missing", offset: 0, length: 1})).status === "permission-denied", "Unshared inspection accepted");
                setAccess("content");

                const waiter = app.manager.input;
                const view = waiter.inputEditorView;
                view.dispatch({changes: {from: 0, to: view.state.doc.length, insert: input}});
                const {revision} = await call("get_session_state");

                const originalRead = waiter.getWorkspaceInput;
                let entered = false;
                let canceled = false;
                waiter.getWorkspaceInput = async (id, max, preview, lifetime) => {
                    entered = true;
                    try {
                        await lifetime.wait(new Promise(() => {}));
                    } catch (error) {
                        canceled = error.status === "canceled";
                        throw error;
                    }
                };
                try {
                    const abort = new AbortController();
                    const callCanceled = invoke("get_session_state", {}, {signal: abort.signal}).then(() => false, () => true);
                    await until(() => entered, "native tool execution");
                    abort.abort();
                    await until(() => canceled, "native execution cancellation");
                    expect(await callCanceled, "Native execution did not reject on abort");
                } finally {
                    waiter.getWorkspaceInput = originalRead;
                }

                const recipe = [
                    {op: "From Hex", args: ["None"]},
                    {op: "From Base64", args: ["A-Za-z0-9+/=", true, false]},
                    {op: "XOR", args: [{option: "Hex", string: "42"}, "Standard", false]},
                    {op: "Gunzip", args: []}
                ];
                const evaluate = (steps, crib) => call("evaluate_recipe", {expectedRevision: revision, recipe: steps, crib});
                const trial = await evaluate(recipe.slice(0, 3), {type: "utf8", value: "invoice_id"});
                expect(trial.status === "success" && trial.crib.matched === false, "Trial should miss the crib");
                expect(trial.stages[2].signature.startsWith("1f8b08"), "Intermediate stage did not identify gzip");
                const result = await evaluate(recipe, {type: "utf8", value: "invoice_id"});
                expect(result.status === "success" && result.crib.offset === 2, "Final crib did not match at byte 2");
                expect((await call("get_session_state")).recipe.length === 0, "Evaluation mutated the native recipe");

                const proposalArgs = {expectedRevision: revision, rationale: "Gzip header and invoice_id verified", resultId: result.resultId};
                expect((await call("propose_recipe", {...proposalArgs, recipe: recipe.slice(0, 3)})).status === "invalid-request", "Mismatched evidence accepted");
                const proposal = await call("propose_recipe", {...proposalArgs, recipe});
                expect(proposal.status === "awaiting-human-review", "Evidence-linked proposal failed");
                const panel = document.getElementById("webmcp-proposal");
                expect(panel.textContent.includes("Crib matched at byte 2") && panel.textContent.includes(`${result.byteLength} output bytes`), "Evidence missing in review");
                panel.querySelector("button:last-child").click();
                const output = () => document.querySelector("#output-text .cm-content").textContent;
                document.getElementById("bake").click();
                await until(() => output() === expectedOutput, "exact native bake output");

                app.manager.controls.saveClick();
                const exported = document.getElementById("save-text-compact").value;
                expect(JSON.parse(exported).length === recipe.length, "Wrong native recipe export");
                window.$("#save-modal").modal("hide");
                app.setRecipeConfig([]);
                await app.manager.output.setOutput("clear output", true);
                await until(() => output() === "clear output", "cleared output pane");
                document.getElementById("load-text").value = exported;
                app.manager.controls.loadButtonClick();
                document.getElementById("bake").click();
                await until(() => output() === expectedOutput, "exact native bake output");
                setAccess("metadata");
                expect((await call("inspect_result", {resultId: result.resultId, offset: 0, length: 1})).status === "permission-denied", "Revocation exposed output");
                setAccess("content");
                expect((await call("inspect_result", {resultId: result.resultId, offset: 0, length: 1})).status === "invalid-request", "Renewed consent restored old output");
                setAccess("off");
                await until(async () => (await context.getTools()).length === 0, "tool removal");
                return {userAgent: navigator.userAgent, canceled, byteLength: result.byteLength, cribOffset: result.crib.offset};
            })().then(done, error => done({error: String(error)}));
        }, [fixture, expected], response => {
            const result = response.value || response;
            console.log(JSON.stringify(result));
            browser.assert.strictEqual(result.error, undefined);
            browser.assert.strictEqual(result.canceled, true);
            browser.assert.strictEqual(result.cribOffset, 2);
        });
    },
    after: browser => browser.end()
};

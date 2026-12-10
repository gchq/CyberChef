/**
 * Tests the opt-in WebMCP adapter against a deterministic mock model context.
 *
 * @license Apache-2.0
 */

module.exports = {
    before: browser => {
        browser.url(browser.launchUrl).waitForElementNotPresent("#loader-wrapper", 10000);
    },

    "WebMCP registration, invocation, redaction and revocation": browser => {
        browser.executeAsync(done => {
            const tools = new Map();
            const modelContext = {
                registerTool: async (tool, options) => {
                    tools.set(tool.name, tool);
                    options.signal.addEventListener("abort", () => tools.delete(tool.name), {once: true});
                },
                waitForToolsUntil: promise => promise
            };
            Object.defineProperty(document, "modelContext", {configurable: true, value: modelContext});
            window.app.setupWebMCPControls();
            document.getElementById("webmcp-metadata").click();
            setTimeout(async () => {
                try {
                    const search = await tools.get("cyberchef_search_operations").execute({query: "From Hex", limit: 5}, {signal: new AbortController().signal});
                    const state = await tools.get("cyberchef_get_session_state").execute({}, {signal: new AbortController().signal});
                    const redacted = state.recipe.every(step => step.args === "redacted");
                    const proposal = await tools.get("cyberchef_propose_recipe").execute({
                        expectedRevision: state.revision,
                        recipe: [{op: "To Hex", args: ["Space"]}],
                        rationale: "<script>window.__proposalXss = true</script>"
                    }, {signal: new AbortController().signal});
                    const rationaleIsText = document.querySelector("#webmcp-proposal").textContent.includes("<script>") &&
                        document.querySelector("#webmcp-proposal script") === null;
                    const revisionBeforeAccept = window.app.webMCP.revision;
                    [...document.querySelectorAll("#webmcp-proposal button")].find(button => button.textContent === "Accept recipe").click();
                    const accepted = window.app.getRecipeConfig()[0]?.op === "To Hex";
                    const acceptanceBaked = window.app.webMCP.revision > revisionBeforeAccept;
                    document.getElementById("webmcp-revert").click();
                    const reverted = window.app.getRecipeConfig().length === 0;
                    const registeredCount = tools.size;
                    document.getElementById("webmcp-content").click();
                    const contentState = await tools.get("cyberchef_get_session_state").execute({}, {signal: new AbortController().signal});
                    const contentShared = Array.isArray(contentState.input.preview) && contentState.input.preview.length <= 256;
                    const nextState = await tools.get("cyberchef_get_session_state").execute({}, {signal: new AbortController().signal});
                    await tools.get("cyberchef_propose_recipe").execute({
                        expectedRevision: nextState.revision,
                        recipe: [{op: "To Hex", args: ["Space"]}],
                        rationale: "Check stale proposals"
                    }, {signal: new AbortController().signal});
                    const revisionBeforeEdit = window.app.webMCP.revision;
                    const inputView = window.app.manager.input.inputEditorView;
                    inputView.dispatch({changes: {from: 0, to: inputView.state.doc.length, insert: "manual edit"}});
                    const immediateRevision = window.app.webMCP.revision > revisionBeforeEdit;
                    const editedState = await tools.get("cyberchef_get_session_state").execute({});
                    const committedEdit = String.fromCharCode(...editedState.input.preview) === "manual edit";
                    const staleDisabled = document.querySelector("#webmcp-proposal button:last-child").disabled;
                    document.querySelector("#webmcp-proposal button:first-of-type").click();
                    const staleRejected = window.app.getRecipeConfig().length === 0;
                    document.getElementById("webmcp-off").click();
                    done({count: registeredCount, found: search.some(operation => operation.id === "From Hex"), redacted, proposed: proposal.status === "awaiting-human-review", rationaleIsText, accepted, acceptanceBaked, reverted, contentShared, immediateRevision, committedEdit, staleDisabled, staleRejected, revoked: tools.size === 0});
                } catch (error) {
                    done({error: error.message});
                }
            }, 0);
        }, [], result => {
            result = result.value || result;
            browser.assert.strictEqual(result.error, undefined);
            browser.assert.strictEqual(result.count, 6);
            browser.assert.strictEqual(result.found, true);
            browser.assert.strictEqual(result.redacted, true);
            browser.assert.strictEqual(result.proposed, true);
            browser.assert.strictEqual(result.rationaleIsText, true);
            browser.assert.strictEqual(result.accepted, true);
            browser.assert.strictEqual(result.acceptanceBaked, true);
            browser.assert.strictEqual(result.reverted, true);
            browser.assert.strictEqual(result.contentShared, true);
            browser.assert.strictEqual(result.immediateRevision, true);
            browser.assert.strictEqual(result.committedEdit, true);
            browser.assert.strictEqual(result.staleDisabled, true);
            browser.assert.strictEqual(result.staleRejected, true);
            browser.assert.strictEqual(result.revoked, true);
        });
    },

    "WebMCP lifetimes, slots, workspace identity and browser restoration": browser => {
        browser.executeAsync(done => {
            (async () => {
                const app = window.app;
                const adapter = app.webMCP;
                const input = app.manager.input;
                const tools = new Map();
                const expect = (condition, label) => {
                    if (!condition) throw new Error(label);
                };
                let failRegistration;
                let delayRegistration = false;
                Object.defineProperty(document, "modelContext", {configurable: true, value: {
                    registerTool: (tool, {signal}) => {
                        tools.set(tool.name, tool);
                        signal.addEventListener("abort", () => {
                            if (tools.get(tool.name) === tool) tools.delete(tool.name);
                        }, {once: true});
                        if (delayRegistration && tool.name === "cyberchef_search_operations") {
                            return new Promise((resolve, reject) => {
                                failRegistration = reject;
                            });
                        }
                        return Promise.resolve();
                    }
                }});

                delayRegistration = true;
                const first = adapter.enable().catch(error => error.message);
                delayRegistration = false;
                await adapter.enable(true);
                failRegistration(new Error("old attempt"));
                expect(await first === "WebMCP tool registration failed" && tools.size === 6, "old registration rolled back the new one");

                const call = (name, args={}, options={}) => tools.get("cyberchef_" + name).execute(args, options);
                let state = await call("get_session_state");
                const recipe = [{op: "To Hex", args: ["Space"]}];
                const evaluation = {expectedRevision: state.revision, recipe};
                expect((await call("evaluate_recipe", {...evaluation, recipe: [{...recipe[0], breakpoint: true}]})).status === "invalid-recipe", "enabled breakpoint evaluated");
                expect((await call("evaluate_recipe", {...evaluation, crib: {type: "hex", value: "0"}})).status === "invalid-request", "malformed crib accepted");
                expect((await call("inspect_result", {resultId: "unknown", offset: -1, length: 1})).status === "invalid-request", "negative range accepted");

                const originalRead = input.getWorkspaceInput;
                input.getWorkspaceInput = (id, max, preview, lifetime) => lifetime.wait(new Promise(() => {}));
                const pending = call("get_session_state");
                adapter.setContentAccess(false);
                adapter.setContentAccess(true);
                expect((await pending).status === "canceled", "revoked call survived renewed consent");

                const canceled = new AbortController();
                const callerRead = call("get_session_state", {}, {signal: canceled.signal});
                canceled.abort();
                expect((await callerRead).status === "canceled", "caller cancellation ignored");
                const jobs = [call("evaluate_recipe", evaluation), call("evaluate_recipe", evaluation)];
                expect((await call("evaluate_recipe", evaluation)).status === "resource-limit", "third job reserved a worker");
                const disableRead = call("get_session_state");
                adapter.disable();
                expect((await disableRead).status === "canceled", "snapshot survived disabled access");
                expect((await Promise.all(jobs)).every(job => job.status === "canceled"), "jobs survived disabled access");

                input.getWorkspaceInput = originalRead;
                await adapter.enable(true);
                state = await call("get_session_state");
                const nextTab = new Promise(resolve => {
                    const original = input.addTab;
                    input.addTab = function(...args) {
                        input.addTab = original;
                        const result = original.apply(this, args);
                        resolve();
                        return result;
                    };
                });
                input.addInput(true);
                await nextTab;
                expect((await call("evaluate_recipe", {expectedRevision: state.revision, recipe})).status === "stale-revision", "tab switch preserved old revision");
                const newState = await call("get_session_state");
                expect(newState.inputId !== state.inputId, "session returned old input ID");
                const breakpointRecipe = [{...recipe[0], breakpoint: true}];
                const proposed = await call("propose_recipe", {expectedRevision: newState.revision, recipe: breakpointRecipe});
                expect(proposed.status === "awaiting-human-review", "native breakpoint proposal rejected");
                document.querySelector("#webmcp-proposal button:last-child").click();
                expect(app.getRecipeConfig()[0].breakpoint, "native breakpoint not restored");
                input.changeTab(state.inputId);
                expect(document.getElementById("webmcp-revert").disabled, "tab switch did not invalidate revert");

                const settings = document.getElementById("webmcp-access");
                const off = document.getElementById("webmcp-off");
                const content = document.getElementById("webmcp-content");
                expect(settings.closest("#options-modal") && !document.querySelector("#recipe [name=webmcp-access]"),
                    "access controls should live in Options");
                content.checked = true;
                window.dispatchEvent(new PageTransitionEvent("pagehide", {persisted: true}));
                expect(off.checked && !content.checked && tools.size === 0, "pagehide preserved permissions");
                content.checked = true;
                window.dispatchEvent(new PageTransitionEvent("pageshow", {persisted: true}));
                expect(off.checked && !content.checked && tools.size === 0, "restoration preserved permissions");
            })().then(() => done(null), error => done(String(error)));
        }, [], result => browser.assert.strictEqual(result.value, null));
    },

    "Browser agent access is an exclusive setting in Options": browser => {
        browser.resizeWindow(1440, 900).click("#options").waitForElementVisible("#webmcp-access");
        browser.expect.element("#webmcp-off").to.be.selected;
        browser.assert.not.elementPresent("#recipe [name=webmcp-access]");
    },

    "WebMCP controls are absent without browser support": browser => {
        browser.execute(() => {
            Object.defineProperty(document, "modelContext", {configurable: true, value: undefined});
            document.getElementById("webmcp-access").hidden = true;
            window.app.setupWebMCPControls();
            return document.getElementById("webmcp-access").hidden;
        }, [], result => browser.assert.strictEqual(result.value, true));
    },

    after: browser => browser.end()
};

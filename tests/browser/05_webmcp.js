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
            document.querySelector(".webmcp-access-label input").click();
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
                    document.querySelectorAll(".webmcp-access-label input")[1].click();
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
                    const deadline = Date.now() + 2000;
                    while (window.app.webMCP.revision === revisionBeforeEdit && Date.now() < deadline) {
                        await new Promise(resolve => setTimeout(resolve, 25));
                    }
                    const staleDisabled = document.querySelector("#webmcp-proposal button:last-child").disabled;
                    document.querySelector("#webmcp-proposal button:first-of-type").click();
                    const staleRejected = window.app.getRecipeConfig().length === 0;
                    document.querySelector(".webmcp-access-label input").click();
                    done({count: registeredCount, found: search.some(operation => operation.id === "From Hex"), redacted, proposed: proposal.status === "awaiting-human-review", rationaleIsText, accepted, acceptanceBaked, reverted, contentShared, staleDisabled, staleRejected, revoked: tools.size === 0});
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
            browser.assert.strictEqual(result.staleDisabled, true);
            browser.assert.strictEqual(result.staleRejected, true);
            browser.assert.strictEqual(result.revoked, true);
        });
    },

    after: browser => browser.end()
};

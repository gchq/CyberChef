/**
 * Optional WebMCP access to the current CyberChef workspace.
 *
 * @license Apache-2.0
 */

import ChefWorker from "worker-loader?inline=no-fallback!../core/ChefWorker.js";
import {analyzeBytes, matchCribBytes, redactRecipeArguments} from "./webmcpUtils.mjs";

const MAX_RESULTS = 64;

/**
 * Registers the read-only discovery tools and human-reviewed recipe proposals.
 */
export default class WebMCP {
    /**
     * @param {App} app
     */
    constructor(app) {
        this.app = app;
        this.controller = null;
        this.contentAccess = false;
        this.proposals = new Map();
        this.lastAcceptedRecipe = null;
        this.results = new Map();
        this.jobs = new Set();
        this.revision = 0;
    }

    /** @returns {boolean} */
    get supported() {
        return Boolean(document.modelContext?.registerTool);
    }

    /**
     * @param {boolean} contentAccess
     * @returns {Promise<PromiseSettledResult[]>}
     */
    enable(contentAccess=false) {
        if (!this.supported) throw new Error("WebMCP is not supported by this browser");
        this.disable();
        this.contentAccess = contentAccess;
        this.controller = new AbortController();
        const signal = this.controller.signal;
        const registrations = [
            this.register("cyberchef_search_operations", "Search CyberChef operations by name, category, or description.", {
                query: {type: "string", maxLength: 200}, limit: {type: "integer", minimum: 1, maximum: 50}
            }, args => this.searchOperations(args), signal, ["query"]),
            this.register("cyberchef_describe_operation", "Get an operation's native CyberChef argument metadata.", {
                id: {type: "string", maxLength: 100}
            }, args => this.describeOperation(args.id), signal),
            this.register("cyberchef_get_session_state", "Read current workspace revision and recipe. Input content is disclosed only with separate permission.", {}, () => this.getSessionState(), signal),
            this.register("cyberchef_evaluate_recipe", "Evaluate an offline recipe in a disposable worker and test literal UTF-8 or hexadecimal cribs.", {
                expectedRevision: {type: "integer", minimum: 0},
                recipe: {type: "array", maxItems: 32, items: {type: "object"}},
                crib: {
                    type: "object",
                    properties: {
                        type: {type: "string", enum: ["utf8", "hex"]},
                        value: {type: "string", maxLength: 256},
                        offset: {type: "integer", minimum: 0},
                        stage: {oneOf: [{type: "string", enum: ["final", "any"]}, {type: "integer", minimum: 0, maximum: 31}]}
                    },
                    required: ["type", "value"],
                    additionalProperties: false
                }
            }, (args, options) => this.evaluateRecipe(args, options.signal || signal), signal, ["expectedRevision", "recipe"]),
            this.register("cyberchef_inspect_result", "Inspect a bounded byte range from a retained evaluation result; requires content permission.", {
                resultId: {type: "string", maxLength: 64}, offset: {type: "integer", minimum: 0}, length: {type: "integer", minimum: 0, maximum: 4096}
            }, args => this.inspectResult(args), signal),
            this.register("cyberchef_propose_recipe", "Submit a recipe for the human to review; this tool never changes the active recipe.", {
                expectedRevision: {type: "integer", minimum: 0},
                recipe: {type: "array", maxItems: 32, items: {type: "object"}},
                rationale: {type: "string", maxLength: 1000}
            }, (args, options) => this.proposeRecipe(args, options.signal || signal), signal)
        ];
        const registered = Promise.allSettled(registrations);
        document.modelContext.waitForToolsUntil?.(registered);
        return registered.then(results => {
            const failure = results.find(result => result.status === "rejected");
            if (failure) {
                this.disable();
                throw new Error("WebMCP tool registration failed");
            }
            return results;
        });
    }

    /**
     * @param {string} name
     * @param {string} description
     * @param {Object} properties
     * @param {Function} execute
     * @param {AbortSignal} signal
     * @param {string[]} [required]
     * @returns {Promise<void>}
     */
    register(name, description, properties, execute, signal, required=Object.keys(properties)) {
        return document.modelContext.registerTool({
            name,
            description,
            inputSchema: {type: "object", properties, required, additionalProperties: false},
            annotations: {readOnlyHint: name !== "cyberchef_propose_recipe", untrustedContentHint: true, consequentialHint: name === "cyberchef_propose_recipe"},
            execute: async (args, options={}) => {
                if (signal.aborted || options.signal?.aborted) throw new Error("Tool call canceled");
                try {
                    const result = await execute(args, options);
                    return result;
                } catch (error) {
                    return {error: error.message || "Tool call failed"};
                }
            }
        }, {signal});
    }

    /**
     * @param {Object} params
     * @param {AbortSignal} signal
     * @returns {Promise<Object>}
     */
    async evaluateRecipe({expectedRevision, recipe, crib}, signal) {
        if (this.jobs.size >= 2) return {status: "resource-limit", message: "At most two evaluations may run at once"};
        if (!this.contentAccess) throw new Error("Enable content disclosure before evaluating recipes");
        if (expectedRevision !== this.revision) throw new Error("Stale workspace revision");
        if (!Array.isArray(recipe) || recipe.length > 32 || recipe.some(step => !step || typeof step.op !== "string" || !Object.hasOwn(this.app.operations, step.op) || !Array.isArray(step.args))) throw new Error("Invalid native recipe");
        if (recipe.some(step => Object.keys(step).some(key => !["op", "args", "disabled", "breakpoint"].includes(key)) ||
            (step.disabled !== undefined && typeof step.disabled !== "boolean") || (step.breakpoint !== undefined && typeof step.breakpoint !== "boolean"))) throw new Error("Invalid native recipe flags");
        const allowed = new Set(["From Hex", "From Base64", "XOR", "Gunzip", "Gzip", "To Base64", "To Hex"]);
        if (recipe.some(step => !allowed.has(step.op))) throw new Error("This operation is not approved for agent evaluation");
        if (crib && (typeof crib !== "object" || !["utf8", "hex"].includes(crib.type) || typeof crib.value !== "string" ||
            Object.keys(crib).some(key => !["type", "value", "stage", "offset"].includes(key)) ||
            (crib.stage !== undefined && crib.stage !== "final" && crib.stage !== "any" && (!Number.isSafeInteger(crib.stage) || crib.stage < 0)) ||
            (crib.offset !== undefined && (!Number.isSafeInteger(crib.offset) || crib.offset < 0)))) throw new Error("Invalid crib");
        const validation = await this.validateRecipe(recipe, signal);
        if (!validation.valid) return {status: "invalid-recipe", message: validation.error};
        const activeTab = this.app.manager.tabs.getActiveTab("input");
        const inputObject = await this.app.manager.input.getInputObj(activeTab);
        if (expectedRevision !== this.revision) throw new Error("Workspace changed while taking the evaluation snapshot");
        const input = inputObject.buffer.slice(0);
        if (input.byteLength > 16 * 1024 * 1024) throw new Error("Input exceeds the 16 MiB evaluation limit");
        const started = performance.now();
        const stageCrib = crib?.stage;
        if (Number.isSafeInteger(stageCrib) && stageCrib >= recipe.length) throw new Error("Crib stage is outside the recipe");
        const observedMatches = [];
        const observedSteps = new Set();
        const jobController = new AbortController();
        const abortJob = () => jobController.abort();
        signal.addEventListener("abort", abortJob, {once: true});
        this.controller?.signal.addEventListener("abort", abortJob, {once: true});
        const worker = new ChefWorker();
        this.jobs.add(worker);
        let timeout;
        const docURL = document.location.href.split(/[#?]/)[0].replace(/\/[^/]*$/, "");
        worker.postMessage({action: "docURL", data: docURL});
        try {
            const execution = new Promise((resolve, reject) => {
                const abort = () => {
                    worker.terminate();
                    reject(new Error("Evaluation canceled"));
                };
                jobController.signal.addEventListener("abort", abort, {once: true});
                worker.addEventListener("message", event => {
                    if (event.data.action === "stageObservation") {
                        observedSteps.add(event.data.data.step);
                        if (!crib || (stageCrib !== "any" && stageCrib !== event.data.data.step)) return;
                        const value = event.data.data.value;
                        const stageBytes = value instanceof ArrayBuffer ? new Uint8Array(value) : ArrayBuffer.isView(value) ? new Uint8Array(value.buffer, value.byteOffset, value.byteLength) : new TextEncoder().encode(String(value));
                        const match = matchCribBytes(stageBytes, {...crib, stage: undefined});
                        observedMatches.push({...match, stage: event.data.data.step});
                        return;
                    }
                    if (event.data.action === "bakeComplete") {
                        jobController.signal.removeEventListener("abort", abort);
                        if (event.data.data.error) {
                            reject(new Error("Recipe execution failed"));
                            return;
                        }
                        resolve(event.data.data.dish.value);
                    } else if (event.data.action === "bakeError") {
                        jobController.signal.removeEventListener("abort", abort);
                        reject(new Error("Recipe execution failed"));
                    }
                });
                worker.addEventListener("error", () => reject(new Error("Evaluation worker failed")), {once: true});
                worker.postMessage({action: "bake", data: {input, recipeConfig: recipe, options: {}, observeStages: stageCrib === "any" || Number.isInteger(stageCrib)}}, [input]);
            });
            const timedOut = new Promise((resolve, reject) => {
                timeout = setTimeout(() => {
                    worker.terminate();
                    reject(new Error("Evaluation timeout"));
                }, 5000);
            });
            const output = await Promise.race([execution, timedOut]);
            const bytes = output instanceof ArrayBuffer ? new Uint8Array(output) : ArrayBuffer.isView(output) ? new Uint8Array(output.buffer, output.byteOffset, output.byteLength) : new TextEncoder().encode(String(output));
            if (bytes.byteLength > 32 * 1024 * 1024) throw new Error("Output exceeds the 32 MiB evaluation limit");
            const finalMatch = matchCribBytes(bytes, crib && {...crib, stage: undefined});
            const assertion = stageCrib === "any" ? observedMatches.find(match => match.matched) || {...finalMatch, stage: "final"} : Number.isInteger(stageCrib) ? observedMatches[0] || {evaluated: observedSteps.has(stageCrib), stage: stageCrib, matched: false, offset: null} : finalMatch;
            if (!this.contentAccess) return {status: "canceled"};
            const id = crypto.randomUUID();
            this.results.set(id, bytes.slice());
            while (this.results.size > MAX_RESULTS) this.results.delete(this.results.keys().next().value);
            return {status: "success", resultId: id, ...analyzeBytes(bytes), preview: Array.from(bytes.subarray(0, 256)), elapsedMs: performance.now() - started, crib: assertion};
        } catch (error) {
            if (jobController.signal.aborted) return {status: "canceled"};
            if (error.message === "Evaluation timeout") return {status: "timeout"};
            if (error.message.includes("limit")) return {status: "resource-limit", message: error.message};
            return {status: "execution-error", message: error.message};
        } finally {
            clearTimeout(timeout);
            worker.terminate();
            this.jobs.delete(worker);
            signal.removeEventListener("abort", abortJob);
            this.controller?.signal.removeEventListener("abort", abortJob);
        }
    }

    /**
     * Validate native operation arguments using CyberChef's own ingredient rules.
     *
     * @param {Object[]} config
     * @returns {Promise<void>}
     */
    async validateRecipe(config, signal) {
        if (this.jobs.size >= 2) throw new Error("At most two agent jobs may run at once");
        const jobController = new AbortController();
        const abortJob = () => jobController.abort();
        signal.addEventListener("abort", abortJob, {once: true});
        this.controller?.signal.addEventListener("abort", abortJob, {once: true});
        const worker = new ChefWorker();
        const id = crypto.randomUUID();
        this.jobs.add(worker);
        const docURL = document.location.href.split(/[#?]/)[0].replace(/\/[^/]*$/, "");
        worker.postMessage({action: "docURL", data: docURL});
        let timeout;
        try {
            return await new Promise((resolve, reject) => {
                const abort = () => {
                    worker.terminate();
                    reject(new Error("Validation canceled"));
                };
                jobController.signal.addEventListener("abort", abort, {once: true});
                worker.addEventListener("message", event => {
                    if (event.data.action !== "recipeValidated" || event.data.data.id !== id) return;
                    jobController.signal.removeEventListener("abort", abort);
                    resolve(event.data.data);
                });
                worker.addEventListener("error", () => reject(new Error("Recipe validation worker failed")), {once: true});
                worker.postMessage({action: "validateRecipe", data: {id, recipeConfig: config}});
                timeout = setTimeout(() => {
                    worker.terminate();
                    reject(new Error("Recipe validation timeout"));
                }, 5000);
            });
        } finally {
            clearTimeout(timeout);
            worker.terminate();
            this.jobs.delete(worker);
            signal.removeEventListener("abort", abortJob);
            this.controller?.signal.removeEventListener("abort", abortJob);
        }
    }

    /**
     * @param {Object} params
     * @returns {Object}
     */
    inspectResult({resultId, offset, length}) {
        if (!this.contentAccess) throw new Error("Content disclosure permission is required");
        const bytes = this.results.get(resultId);
        if (!bytes || !Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || offset + length > bytes.length || length > 4096) throw new Error("Invalid result range");
        return {offset, bytes: Array.from(bytes.subarray(offset, offset + length))};
    }

    /**
     * @param {Object} [params]
     * @returns {Object[]}
     */
    searchOperations({query="", limit=20}={}) {
        if (typeof query !== "string" || query.length > 200 || !Number.isInteger(limit) || limit < 1 || limit > 50) throw new Error("Invalid search parameters");
        const needle = query.toLowerCase();
        const categories = new Map();
        for (const category of this.app.categories) {
            for (const id of category.ops) categories.set(id, category.name);
        }
        return Object.entries(this.app.operations)
            .filter(([id, op]) => `${id} ${categories.get(id) || ""} ${op.description || ""}`.toLowerCase().includes(needle))
            .slice(0, limit).map(([id, op]) => ({id, category: categories.get(id), description: op.description}));
    }

    /**
     * @param {string} id
     * @returns {Object}
     */
    describeOperation(id) {
        const op = Object.hasOwn(this.app.operations, id) ? this.app.operations[id] : null;
        if (!op) throw new Error("Unknown operation ID");
        const category = this.app.categories.find(value => value.ops.includes(id))?.name;
        return {id, category, description: op.description, args: op.args || []};
    }

    /** @returns {Object} */
    async getSessionState() {
        const revision = this.revision;
        const activeTab = this.app.manager.tabs.getActiveTab("input");
        const inputObject = await this.app.manager.input.getInputObj(activeTab);
        if (revision !== this.revision) throw new Error("Workspace changed while reading the session snapshot");
        const recipe = this.app.getRecipeConfig();
        const sessionRecipe = this.contentAccess ? recipe : redactRecipeArguments(recipe);
        return {
            revision,
            recipe: sessionRecipe,
            input: this.contentAccess ? {
                size: inputObject.buffer.byteLength,
                type: inputObject.type,
                encoding: inputObject.encoding,
                preview: Array.from(new Uint8Array(inputObject.buffer).subarray(0, 256)),
                truncated: inputObject.buffer.byteLength > 256
            } : {
                size: inputObject.buffer.byteLength,
                type: inputObject.type,
                encoding: inputObject.encoding,
                redacted: true
            },
            baking: this.app.baking
        };
    }

    /**
     * @param {Object} params
     * @returns {Object}
     */
    async proposeRecipe({expectedRevision, recipe, rationale=""}, signal) {
        if (expectedRevision !== this.revision) throw new Error("Stale workspace revision; read the session again");
        if (typeof rationale !== "string" || rationale.length > 1000) throw new Error("Invalid proposal rationale");
        if (!Array.isArray(recipe) || recipe.length > 32 || recipe.some(step => !step || typeof step.op !== "string" || !Object.hasOwn(this.app.operations, step.op) || !Array.isArray(step.args))) {
            throw new Error("Invalid native recipe");
        }
        if (recipe.some(step => Object.keys(step).some(key => !["op", "args", "disabled", "breakpoint"].includes(key)) ||
            (step.disabled !== undefined && typeof step.disabled !== "boolean") || (step.breakpoint !== undefined && typeof step.breakpoint !== "boolean"))) throw new Error("Invalid native recipe flags");
        const validation = await this.validateRecipe(recipe, signal);
        if (!validation.valid) throw new Error(validation.error || "Invalid recipe");
        if (expectedRevision !== this.revision) throw new Error("Workspace changed while validating the proposal");
        const id = crypto.randomUUID();
        this.proposals.set(id, {recipe: structuredClone(recipe), rationale, revision: expectedRevision});
        while (this.proposals.size > MAX_RESULTS) this.proposals.delete(this.proposals.keys().next().value);
        this.showProposal(id);
        return {id, status: "awaiting-human-review", expectedRevision};
    }

    /**
     * @param {string} id
     */
    showProposal(id) {
        const proposal = this.proposals.get(id);
        if (!proposal) return;
        let panel = document.getElementById("webmcp-proposal");
        if (panel) return;
        if (!panel) {
            panel = document.createElement("section");
            panel.id = "webmcp-proposal";
            panel.setAttribute("aria-labelledby", "webmcp-proposal-title");
            panel.setAttribute("role", "region");
            panel.style.cssText = "position:fixed;z-index:10000;inset:auto 1rem 1rem auto;max-width:min(42rem,90vw);max-height:70vh;overflow:auto;background:var(--bs-body-bg,#fff);color:var(--bs-body-color,#222);border:2px solid #666;padding:1rem;box-shadow:0 0 1rem #0008";
            document.body.appendChild(panel);
        }
        panel.replaceChildren();
        panel.dataset.proposalId = id;
        const title = document.createElement("h2");
        title.id = "webmcp-proposal-title";
        title.textContent = "Agent recipe proposal (untrusted text)";
        panel.appendChild(title);
        const rationale = document.createElement("p");
        rationale.textContent = proposal.rationale;
        panel.appendChild(rationale);
        const currentTitle = document.createElement("h3");
        currentTitle.textContent = "Current recipe";
        const current = document.createElement("pre");
        current.textContent = JSON.stringify(this.app.getRecipeConfig(), null, 2);
        const proposedTitle = document.createElement("h3");
        proposedTitle.textContent = "Proposed recipe";
        const proposed = document.createElement("pre");
        proposed.textContent = JSON.stringify(proposal.recipe, null, 2);
        panel.append(currentTitle, current, proposedTitle, proposed);
        const status = document.createElement("p");
        const updateStatus = () => {
            const stale = !this.proposals.has(id) || proposal.revision !== this.revision;
            status.textContent = stale ? "Stale proposal: the workspace has changed." : `Workspace revision ${proposal.revision}`;
            accept.disabled = stale;
        };
        status.textContent = proposal.revision === this.revision ? `Workspace revision ${proposal.revision}` : "Stale proposal: the workspace has changed.";
        panel.appendChild(status);
        const reject = document.createElement("button");
        reject.type = "button";
        reject.textContent = "Reject";
        reject.addEventListener("click", () => this.closeProposal(id));
        const accept = document.createElement("button");
        accept.type = "button";
        accept.textContent = "Accept recipe";
        accept.disabled = proposal.revision !== this.revision;
        accept.addEventListener("click", () => {
            if (!this.proposals.has(id)) return;
            if (proposal.revision !== this.revision) {
                status.textContent = "Stale proposal: read the current session and propose again.";
                accept.disabled = true;
                return;
            }
            const previousRecipe = this.app.getRecipeConfig();
            this.app.setRecipeConfig(proposal.recipe);
            window.dispatchEvent(this.app.manager.statechange);
            this.lastAcceptedRecipe = {recipe: previousRecipe, revision: this.revision};
            this.showRevertButton();
            this.closeProposal(id);
        });
        panel.append(reject, accept);
        panel._revisionListener = updateStatus;
        window.addEventListener("statechange", updateStatus);
        reject.focus();
    }

    /**
     * @param {string} id
     */
    closeProposal(id) {
        this.proposals.delete(id);
        const panel = document.getElementById("webmcp-proposal");
        if (panel?._revisionListener) window.removeEventListener("statechange", panel._revisionListener);
        panel?.remove();
        const next = this.proposals.keys().next().value;
        if (next) this.showProposal(next);
    }

    /** Adds a one-step native recipe restore control after acceptance. */
    showRevertButton() {
        const controls = document.querySelector("#recipe .title .pane-controls");
        if (!controls || document.getElementById("webmcp-revert")) return;
        const button = document.createElement("button");
        button.id = "webmcp-revert";
        button.type = "button";
        button.className = "btn btn-primary";
        button.textContent = "Revert accepted agent recipe";
        button.addEventListener("click", () => {
            if (!this.lastAcceptedRecipe) return;
            if (this.lastAcceptedRecipe.revision !== this.revision) {
                this.app.alert("The workspace changed since acceptance. Reverting could overwrite manual edits.");
                button.disabled = true;
                return;
            }
            this.app.setRecipeConfig(this.lastAcceptedRecipe.recipe);
            this.lastAcceptedRecipe = null;
            window.dispatchEvent(this.app.manager.statechange);
            button.remove();
        });
        window.addEventListener("statechange", () => {
            button.disabled = !this.lastAcceptedRecipe || this.lastAcceptedRecipe.revision !== this.revision;
        });
        controls.appendChild(button);
    }

    /** Revoke tools and cancel active experiments. */
    disable() {
        this.controller?.abort();
        for (const worker of this.jobs) worker.terminate();
        this.jobs.clear();
        this.controller = null;
        this.contentAccess = false;
        this.proposals.clear();
        const panel = document.getElementById("webmcp-proposal");
        if (panel?._revisionListener) window.removeEventListener("statechange", panel._revisionListener);
        panel?.remove();
        this.results.clear();
    }
}

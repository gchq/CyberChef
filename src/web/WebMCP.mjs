/**
 * Optional WebMCP access to the current CyberChef workspace.
 *
 * @license Apache-2.0
 */

import ChefWorker from "worker-loader?inline=no-fallback!../core/ChefWorker.js";
import {redactRecipeArguments} from "../core/webmcpEvidence.mjs";
import {ExperimentError, failure, MAX_INPUT, MAX_RESULTS} from "../core/webmcpContract.mjs";
import {objectSchema, matchesSchema, recipeSchema, cribSchema, revisionSchema, resultIdSchema} from "./webmcpSchemas.mjs";
import {CallLifetime, RetainedResults} from "./webmcpLifetime.mjs";
import {ExperimentJobs} from "./webmcpJobs.mjs";
import {WorkspaceSnapshot} from "./webmcpWorkspace.mjs";

const EVALUATION_OPS = new Set(["From Hex", "From Base64", "XOR", "Gunzip", "Gzip", "To Base64", "To Hex"]);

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
        this.consent = null;
        this.proposals = new Map();
        this.lastAcceptedRecipe = null;
        this.results = new RetainedResults();
        this.jobs = new ExperimentJobs(() => new ChefWorker(), () => document.location.href.split(/[#?]/)[0].replace(/\/[^/]*$/, ""));
        this.workspace = new WorkspaceSnapshot(
            () => app.manager.tabs.getActiveTab("input"),
            (...args) => app.manager.input.getWorkspaceInput(...args)
        );
    }

    /** @returns {number} */
    get revision() {
        return this.workspace.revision;
    }

    /** Returns the current or legacy WebMCP API exposed by the browser. */
    get modelContext() {
        const documentModelContext = document.modelContext;
        if (typeof documentModelContext?.registerTool === "function") return documentModelContext;
        return navigator.modelContext;
    }

    /** @returns {boolean} */
    get supported() {
        return typeof this.modelContext?.registerTool === "function";
    }

    /**
     * @param {boolean} contentAccess
     * @returns {Promise<PromiseSettledResult[]>}
     */
    enable(contentAccess=false) {
        const modelContext = this.modelContext;
        if (typeof modelContext?.registerTool !== "function") {
            throw new Error("WebMCP is not supported by this browser");
        }
        this.disable();
        this.controller = new AbortController();
        this.setContentAccess(contentAccess);
        const signal = this.controller.signal;
        const registrations = [
            this.register("cyberchef_search_operations", "Search CyberChef operations by name, category, or description.", {
                query: {type: "string", maxLength: 200}, limit: {type: "integer", minimum: 1, maximum: 50}
            }, args => this.searchOperations(args), signal, ["query"]),
            this.register("cyberchef_describe_operation", "Get an operation's native CyberChef argument metadata.", {
                id: {type: "string", maxLength: 100}
            }, args => this.describeOperation(args.id), signal),
            this.register("cyberchef_get_session_state", "Read current workspace revision and recipe. Input content is disclosed only with separate permission.", {},
                (args, call, consent) => this.getSessionState(call, consent), signal),
            this.register("cyberchef_evaluate_recipe", "Evaluate an offline recipe in a disposable worker and test literal UTF-8 or hexadecimal cribs.", {
                expectedRevision: revisionSchema, recipe: recipeSchema, crib: cribSchema
            }, (args, call, consent) => this.evaluateRecipe(args, call, consent), signal, ["expectedRevision", "recipe"]),
            this.register("cyberchef_inspect_result", "Inspect a bounded byte range from a retained evaluation result. Requires content permission.", {
                resultId: resultIdSchema, offset: revisionSchema, length: {type: "integer", minimum: 0, maximum: 4096}
            }, args => this.inspectResult(args), signal),
            this.register("cyberchef_propose_recipe", "Submit a recipe for human review in CyberChef.", {
                expectedRevision: revisionSchema, recipe: recipeSchema, rationale: {type: "string", maxLength: 1000},
                resultId: resultIdSchema
            }, (args, call, consent) => this.proposeRecipe(args, call, consent), signal, ["expectedRevision", "recipe"])
        ];
        const registered = Promise.allSettled(registrations);
        modelContext.waitForToolsUntil?.(registered);
        return registered.then(results => {
            const failure = results.find(result => result.status === "rejected");
            if (failure) {
                if (this.controller?.signal === signal) this.disable();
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
    async register(name, description, properties, execute, signal, required=Object.keys(properties)) {
        const inputSchema = objectSchema(properties, required);
        return this.modelContext.registerTool({
            name,
            description,
            inputSchema,
            annotations: {readOnlyHint: name !== "cyberchef_propose_recipe", untrustedContentHint: true, consequentialHint: name === "cyberchef_propose_recipe"},
            execute: async (args, options={}) => {
                const signals = [signal];
                if (options.signal) signals.push(options.signal);
                const needsContent = name === "cyberchef_evaluate_recipe" || name === "cyberchef_inspect_result" ||
                    (name === "cyberchef_propose_recipe" && args?.resultId !== undefined);
                const consent = needsContent || name === "cyberchef_get_session_state" ? this.consent : null;
                if (consent) signals.push(consent.signal);
                const call = new CallLifetime(signals);
                try {
                    call.check();
                    if (!matchesSchema(inputSchema, args)) throw new ExperimentError("invalid-request", "Invalid tool arguments");
                    if (needsContent && !consent) throw new ExperimentError("permission-denied", "Enable Share content first");
                    const result = await execute(args, call, consent);
                    call.check();
                    return result;
                } catch (error) {
                    return failure(error);
                } finally {
                    call.close();
                }
            }
        }, {signal});
    }

    /** @param {boolean} enabled */
    setContentAccess(enabled) {
        if (enabled && this.controller) {
            this.consent ??= new AbortController();
        } else {
            this.consent?.abort();
            this.consent = null;
            this.results.clear();
        }
    }

    /**
     * @param {Object} params
     * @param {CallLifetime} call
     * @param {AbortController} consent
     * @returns {Promise<Object>}
     */
    async evaluateRecipe({expectedRevision, recipe, crib}, call, consent) {
        this.workspace.check(expectedRevision);
        if (recipe.some(step => !EVALUATION_OPS.has(step.op) || (step.breakpoint && !step.disabled))) {
            throw new ExperimentError("invalid-recipe", "Evaluation requires an approved operation and no enabled breakpoints");
        }
        if (typeof crib?.stage === "number" && crib.stage >= recipe.length) {
            throw new ExperimentError("invalid-request", "Crib stage is outside the recipe");
        }
        return this.jobs.run(call, async worker => {
            await this.validateRecipe(recipe, call, worker);
            const {input, inputId} = await this.workspace.read(expectedRevision, call, MAX_INPUT);
            call.check();
            this.workspace.check(expectedRevision, inputId);
            if (!input.buffer || input.size > MAX_INPUT) throw new ExperimentError("resource-limit", "Input exceeds the 16 MiB evaluation limit");
            const response = await this.jobs.request(worker, call, {
                action: "evaluate", data: {input: input.buffer, recipe, crib}
            }, "evaluationComplete", [input.buffer]);
            call.check();
            this.workspace.check(expectedRevision, inputId);
            if (response.status !== "success") return response;
            const {output, evidence, stages, crib: assertion} = response;
            const resultId = this.results.add({output, evidence, assertion, consent, revision: expectedRevision, inputId, recipeKey: this.recipeKey(recipe)});
            return {status: "success", resultId, ...evidence, stages, preview: Array.from(new Uint8Array(output, 0, Math.min(256, output.byteLength))),
                elapsedMs: performance.now() - call.started, crib: assertion};
        });
    }

    /**
     * @param {import("../core/webmcpContract.mjs").RecipeStep[]} recipe
     * @param {CallLifetime} call
     * @param {Worker} worker
     */
    async validateRecipe(recipe, call, worker) {
        if (recipe.some(step => !Object.hasOwn(this.app.operations, step.op))) {
            throw new ExperimentError("invalid-recipe", "Unknown recipe operation");
        }
        const validation = await this.jobs.request(worker, call, {
            action: "validateRecipe", data: {recipeConfig: recipe}
        }, "recipeValidated");
        call.check();
        if (!validation.valid) throw new ExperimentError("invalid-recipe", validation.error);
    }

    /**
     * @param {Object} params
     * @returns {Object}
     */
    inspectResult({resultId, offset, length}) {
        const result = this.results.get(resultId);
        if (!result || offset > result.output.byteLength || length > result.output.byteLength - offset) {
            throw new ExperimentError("invalid-request", "Unknown result or invalid byte range");
        }
        return {offset, bytes: Array.from(new Uint8Array(result.output, offset, length))};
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
        if (!op) throw new ExperimentError("invalid-request", "Unknown operation ID");
        const category = this.app.categories.find(value => value.ops.includes(id))?.name;
        return {id, category, description: op.description, args: op.args || []};
    }

    /** Advance the revision synchronously and invalidate native review controls. */
    workspaceChanged() {
        this.workspace.revision++;
        this.updateProposalStatus?.();
        const revert = document.getElementById("webmcp-revert");
        if (revert) revert.disabled = true;
    }

    /**
     * @param {CallLifetime} call
     * @param {AbortController | null} consent
     * @returns {Promise<Object>}
     */
    async getSessionState(call, consent) {
        const revision = this.revision;
        const {inputId, input} = await this.workspace.read(revision, call, consent ? 256 : 0, Boolean(consent));
        call.check();
        this.workspace.check(revision, inputId);
        const recipe = this.app.getRecipeConfig();
        const {size, type, encoding} = input;
        return {
            revision,
            inputId,
            recipe: consent ? recipe : redactRecipeArguments(recipe),
            input: consent ? {size, type, encoding, preview: Array.from(new Uint8Array(input.buffer)), truncated: size > 256} :
                {size, type, encoding, redacted: true},
            baking: this.app.baking
        };
    }

    /**
     * @param {import("../core/webmcpContract.mjs").RecipeStep[]} recipe
     * @returns {string}
     */
    recipeKey(recipe) {
        return JSON.stringify(recipe.map(({op, args, disabled=false, breakpoint=false}) =>
            [op, args.map(arg => typeof arg === "object" ? [arg.option, arg.string] : arg), disabled, breakpoint]));
    }

    /**
     * @param {Object} params
     * @param {CallLifetime} call
     * @param {AbortController | null} consent
     * @returns {Promise<Object>}
     */
    async proposeRecipe({expectedRevision, recipe, rationale="", resultId}, call, consent) {
        const inputId = this.workspace.activeInput();
        this.workspace.check(expectedRevision, inputId);
        await this.jobs.run(call, worker => this.validateRecipe(recipe, call, worker));
        call.check();
        this.workspace.check(expectedRevision, inputId);
        let evidence;
        if (resultId !== undefined) {
            const result = this.results.get(resultId);
            if (!result || result.consent !== consent || !this.workspace.matches(result.revision, result.inputId) || result.recipeKey !== this.recipeKey(recipe)) {
                throw new ExperimentError("invalid-request", "The evaluation must match this workspace and proposed recipe");
            }
            evidence = {size: result.evidence.byteLength, crib: result.assertion};
        }
        const id = crypto.randomUUID();
        this.proposals.set(id, {recipe: structuredClone(recipe), rationale, revision: expectedRevision, inputId, evidence});
        if (this.proposals.size > MAX_RESULTS) {
            const oldest = this.proposals.keys().next().value;
            if (document.getElementById("webmcp-proposal")?.dataset.proposalId === oldest) this.closeProposal(oldest);
            else this.proposals.delete(oldest);
        }
        this.showProposal(id);
        return {id, status: "awaiting-human-review", expectedRevision};
    }

    /**
     * @param {string} id
     */
    showProposal(id) {
        const proposal = this.proposals.get(id);
        if (!proposal) return;
        if (document.getElementById("webmcp-proposal")) return;
        const panel = document.createElement("section");
        panel.id = "webmcp-proposal";
        panel.setAttribute("aria-labelledby", "webmcp-proposal-title");
        panel.setAttribute("role", "region");
        panel.style.cssText = "position:fixed;z-index:10000;inset:auto 1rem 1rem auto;max-width:min(42rem,90vw);max-height:70vh;overflow:auto;background:var(--bs-body-bg,#fff);color:var(--bs-body-color,#222);border:2px solid #666;padding:1rem;box-shadow:0 0 1rem #0008";
        document.body.appendChild(panel);
        panel.dataset.proposalId = id;
        const title = document.createElement("h2");
        title.id = "webmcp-proposal-title";
        title.textContent = "Agent recipe proposal (untrusted text)";
        panel.appendChild(title);
        const rationale = document.createElement("p");
        rationale.textContent = proposal.rationale;
        panel.appendChild(rationale);
        const evidence = document.createElement("p");
        if (proposal.evidence) {
            const {size, crib} = proposal.evidence;
            const assertion = !crib.evaluated ? "Crib not evaluated" :
                crib.matched ? `Crib matched at byte ${crib.offset} (stage ${crib.stage})` : "Crib did not match";
            evidence.textContent = `${size} output bytes. ${assertion}.`;
        } else {
            evidence.textContent = "Unevaluated recipe";
        }
        panel.appendChild(evidence);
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
        const isStale = () => !this.proposals.has(id) || !this.workspace.matches(proposal.revision, proposal.inputId);
        const updateStatus = () => {
            const stale = isStale();
            status.textContent = stale ? "Stale proposal: the workspace has changed." : `Workspace revision ${proposal.revision}`;
            accept.disabled = stale;
        };
        panel.appendChild(status);
        const reject = document.createElement("button");
        reject.type = "button";
        reject.textContent = "Reject";
        reject.addEventListener("click", () => this.closeProposal(id));
        const accept = document.createElement("button");
        accept.type = "button";
        accept.textContent = "Accept recipe";
        accept.addEventListener("click", () => {
            if (isStale()) {
                updateStatus();
                return;
            }
            const previousRecipe = this.app.getRecipeConfig();
            this.app.setRecipeConfig(proposal.recipe);
            window.dispatchEvent(this.app.manager.statechange);
            this.lastAcceptedRecipe = {recipe: previousRecipe, revision: this.revision, inputId: proposal.inputId};
            this.showRevertButton();
            this.closeProposal(id);
        });
        panel.append(reject, accept);
        this.updateProposalStatus = updateStatus;
        updateStatus();
        reject.focus();
    }

    /**
     * @param {string} id
     */
    closeProposal(id) {
        this.proposals.delete(id);
        const panel = document.getElementById("webmcp-proposal");
        this.updateProposalStatus = null;
        panel?.remove();
        const next = this.proposals.keys().next().value;
        if (next) this.showProposal(next);
    }

    /** Adds a one-step native recipe restore control after acceptance. */
    showRevertButton() {
        const controls = document.getElementById("webmcp-access");
        if (!controls) return;
        document.getElementById("webmcp-revert")?.remove();
        const button = document.createElement("button");
        button.id = "webmcp-revert";
        button.type = "button";
        button.className = "btn btn-secondary mt-2 text-wrap";
        button.textContent = "Restore previous recipe";
        button.addEventListener("click", () => {
            if (!this.lastAcceptedRecipe) return;
            if (!this.workspace.matches(this.lastAcceptedRecipe.revision, this.lastAcceptedRecipe.inputId)) {
                this.app.alert("The workspace changed since acceptance. Reverting could overwrite manual edits.");
                button.disabled = true;
                return;
            }
            this.app.setRecipeConfig(this.lastAcceptedRecipe.recipe);
            this.lastAcceptedRecipe = null;
            window.dispatchEvent(this.app.manager.statechange);
            button.remove();
        });
        controls.appendChild(button);
    }

    /** Revoke tools and cancel active experiments. */
    disable() {
        this.controller?.abort();
        this.controller = null;
        this.setContentAccess(false);
        this.proposals.clear();
        const panel = document.getElementById("webmcp-proposal");
        this.updateProposalStatus = null;
        panel?.remove();
    }
}

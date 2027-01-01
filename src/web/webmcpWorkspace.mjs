import {ExperimentError} from "../core/webmcpContract.mjs";

/** @typedef {import("./webmcpLifetime.mjs").CallLifetime} CallLifetime */
/** @typedef {{size: number, type: string, encoding: number, buffer?: ArrayBuffer}} WorkspaceInput */

/** Binds an input-worker snapshot to one active tab and visible workspace revision. */
export class WorkspaceSnapshot {
    /**
     * @param {() => number} activeInput
     * @param {(id: number, maxBytes: number, preview: boolean, call: CallLifetime, checkRevision: () => void) => Promise<WorkspaceInput | null>} readInput
     */
    constructor(activeInput, readInput) {
        this.activeInput = activeInput;
        this.readInput = readInput;
        this.revision = 0;
    }

    /** @param {number} revision @param {number} inputId @returns {boolean} */
    matches(revision, inputId) {
        return revision === this.revision && inputId === this.activeInput();
    }

    /** @param {number} revision @param {number} [inputId] */
    check(revision, inputId=this.activeInput()) {
        if (!this.matches(revision, inputId)) {
            throw new ExperimentError("stale-revision", "The workspace changed. Read the session again.");
        }
    }

    /**
     * @param {number} revision
     * @param {CallLifetime} call
     * @param {number} maxBytes
     * @param {boolean} [preview]
     * @returns {Promise<{inputId: number, input: WorkspaceInput}>}
     */
    async read(revision, call, maxBytes, preview=false) {
        const inputId = this.activeInput();
        this.check(revision, inputId);
        const input = await this.readInput(inputId, maxBytes, preview, call, () => this.check(revision, inputId));
        call.check();
        this.check(revision, inputId);
        if (!input) throw new ExperimentError("stale-revision", "The active input is unavailable");
        return {inputId, input};
    }
}

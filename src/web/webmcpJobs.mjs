import {ExperimentError} from "../core/webmcpContract.mjs";

/** @typedef {import("./webmcpLifetime.mjs").CallLifetime} CallLifetime */

/** Owns the worker slots and request lifecycle for agent jobs. */
export class ExperimentJobs {
    /**
     * @param {() => Worker} createWorker
     * @param {() => string} documentRoot
     */
    constructor(createWorker, documentRoot) {
        this.createWorker = createWorker;
        this.documentRoot = documentRoot;
        this.slots = new Set();
    }

    /**
     * @template T
     * @param {CallLifetime} call
     * @param {(worker: Worker) => Promise<T>} execute
     * @returns {Promise<T>}
     */
    async run(call, execute) {
        if (this.slots.size >= 2) throw new ExperimentError("resource-limit", "At most two agent jobs may run at once");
        const slot = {};
        this.slots.add(slot);
        let worker;
        try {
            call.check();
            worker = this.createWorker();
            worker.postMessage({action: "docURL", data: this.documentRoot()});
            return await execute(worker);
        } finally {
            worker?.terminate();
            this.slots.delete(slot);
        }
    }

    /**
     * @param {Worker} worker
     * @param {CallLifetime} call
     * @param {import("../core/webmcpContract.mjs").ExperimentRequest} message
     * @param {import("../core/webmcpContract.mjs").ExperimentResponse["action"]} action
     * @param {Transferable[]} [transfer]
     * @returns {Promise<Object>}
     */
    async request(worker, call, message, action, transfer=[]) {
        call.check();
        const listener = new AbortController();
        try {
            return await call.wait(new Promise((resolve, reject) => {
                worker.addEventListener("message", event => {
                    if (event.data.action === action) resolve(event.data.data);
                }, {signal: listener.signal});
                worker.addEventListener("error", () => reject(new ExperimentError("execution-error", "Experiment worker failed")), {signal: listener.signal});
                worker.addEventListener("messageerror", () => reject(new ExperimentError("execution-error", "Invalid worker message")), {signal: listener.signal});
                worker.postMessage(message, transfer);
            }));
        } finally {
            listener.abort();
        }
    }
}

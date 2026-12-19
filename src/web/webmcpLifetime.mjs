import {ExperimentError, MAX_RESULTS, MAX_RETAINED} from "../core/webmcpContract.mjs";

/** A call retains the initial registration, consent and caller signals. */
export class CallLifetime {
    /**
     * @param {AbortSignal[]} signals
     * @param {number} [duration]
     */
    constructor(signals, duration=5000) {
        this.started = performance.now();
        this.deadline = this.started + duration;
        this.cancellation = AbortSignal.any(signals);
        this.timer = new AbortController();
        this.timeout = setTimeout(() => this.timer.abort(), duration);
        this.signal = AbortSignal.any([this.cancellation, this.timer.signal]);
    }

    /** Check both the signals and the clock after asynchronous work. */
    check() {
        if (this.cancellation.aborted) throw new ExperimentError("canceled");
        if (this.timer.signal.aborted || performance.now() >= this.deadline) throw new ExperimentError("timeout");
    }

    /**
     * @template T
     * @param {Promise<T>} promise
     * @returns {Promise<T>}
     */
    async wait(promise) {
        this.check();
        /** @type {() => void} */
        let abort = () => {};
        try {
            const canceled = new Promise((resolve, reject) => {
                abort = () => {
                    try {
                        this.check();
                    } catch (error) {
                        reject(error);
                    }
                };
                this.signal.addEventListener("abort", abort, {once: true});
            });
            const result = await Promise.race([promise, canceled]);
            this.check();
            return result;
        } finally {
            this.signal.removeEventListener("abort", abort);
        }
    }

    /** Release the deadline timer. */
    close() {
        clearTimeout(this.timeout);
    }
}

/** @template {{output: ArrayBuffer}} T */
export class RetainedResults {
    /** Create an empty result store. */
    constructor() {
        /** @type {Map<string, T>} */
        this.entries = new Map();
        this.size = 0;
    }

    /** @param {T} result @returns {string} */
    add(result) {
        const id = crypto.randomUUID();
        this.entries.set(id, result);
        this.size += result.output.byteLength;
        for (const [oldId, old] of this.entries) {
            if (this.entries.size <= MAX_RESULTS && this.size <= MAX_RETAINED) break;
            this.entries.delete(oldId);
            this.size -= old.output.byteLength;
        }
        return id;
    }

    /** @param {string} id @returns {T | undefined} */
    get(id) {
        return this.entries.get(id);
    }

    /** Drop every retained output. */
    clear() {
        this.entries.clear();
        this.size = 0;
    }
}

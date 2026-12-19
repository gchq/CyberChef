/** @typedef {string | number | boolean | {option: string, string: string}} RecipeArgument */
/** @typedef {{op: string, args: RecipeArgument[], disabled?: boolean, breakpoint?: boolean}} RecipeStep */
/** @typedef {{type: "utf8" | "hex", value: string, offset?: number, stage?: "final" | "any" | number}} Crib */
/** @typedef {{evaluated: boolean, stage?: "final" | number, matched?: boolean, offset?: number | null, length?: number}} CribResult */
/** @typedef {{byteLength: number, entropy: number, entropySampleSize: number, validUtf8: boolean, signature: string}} ByteEvidence */
/** @typedef {{status: "invalid-request" | "invalid-recipe" | "stale-revision" | "canceled" | "timeout" | "execution-error" | "resource-limit" | "permission-denied" | "unavailable", message?: string}} Failure */
/** @typedef {{status: "success", output: ArrayBuffer, evidence: ByteEvidence, stages: (ByteEvidence & {step: number})[], crib: CribResult} | Failure} ExperimentOutcome */
/** @typedef {{action: "evaluate", data: {input: ArrayBuffer, recipe: RecipeStep[], crib?: Crib}} | {action: "validateRecipe", data: {recipeConfig: RecipeStep[]}}} ExperimentRequest */
/** @typedef {{action: "evaluationComplete", data: ExperimentOutcome} | {action: "recipeValidated", data: {valid: boolean, error?: string}}} ExperimentResponse */

export const MAX_INPUT = 16 * 1024 * 1024;
export const MAX_OUTPUT = 32 * 1024 * 1024;
export const MAX_STEPS = 32;
export const MAX_RESULTS = 64;
export const MAX_RETAINED = 64 * 1024 * 1024;

/** A stable failure that can cross the tool or worker boundary. */
export class ExperimentError extends Error {
    /** @param {Failure["status"]} status @param {string} [message] */
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

/** @param {unknown} error @returns {Failure} */
export function failure(error) {
    if (error instanceof ExperimentError) return {status: error.status, message: error.message};
    return {status: "execution-error", message: "Experiment execution failed"};
}

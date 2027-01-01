import Dish from "./Dish.mjs";
import Recipe from "./Recipe.mjs";
import {ExperimentError, failure, MAX_INPUT, MAX_OUTPUT} from "./webmcpContract.mjs";
import {analyzeBytes, matchCribBytes} from "./webmcpEvidence.mjs";

/** @param {ArrayBuffer} input @returns {Promise<ArrayBuffer>} */
export async function boundedGunzip(input) {
    if (typeof DecompressionStream !== "function") {
        throw new ExperimentError("unavailable", "Isolated Gunzip requires DecompressionStream");
    }
    const reader = new Blob([input]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
    const chunks = [];
    let length = 0;
    try {
        while (true) {
            const {value, done} = await reader.read();
            if (done) break;
            length += value.byteLength;
            if (length > MAX_OUTPUT) {
                await reader.cancel();
                throw new ExperimentError("resource-limit", "Gunzip exceeded the 32 MiB stage limit");
            }
            chunks.push(value);
        }
    } finally {
        reader.releaseLock();
    }
    const result = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.byteLength;
    }
    return result.buffer;
}

/** @param {Dish} dish @returns {Promise<ArrayBuffer>} */
async function boundedBytes(dish) {
    // The allowed operations produce strings, byte arrays and ArrayBuffers.
    const size = dish.value instanceof ArrayBuffer ? dish.value.byteLength : dish.value.length;
    if (size > MAX_OUTPUT) throw new ExperimentError("resource-limit", "Output exceeded the 32 MiB stage limit");
    const buffer = await new Dish(dish).get(Dish.ARRAY_BUFFER);
    if (buffer.byteLength > MAX_OUTPUT) throw new ExperimentError("resource-limit", "Output exceeded the 32 MiB stage limit");
    return buffer;
}

/**
 * @param {Extract<import("./webmcpContract.mjs").ExperimentRequest, {action: "evaluate"}>["data"]} request
 * @returns {Promise<import("./webmcpContract.mjs").ExperimentOutcome>}
 */
export async function runExperiment({input, recipe, crib}) {
    try {
        if (input.byteLength > MAX_INPUT) throw new ExperimentError("resource-limit", "Input exceeded the 16 MiB limit");
        const dish = new Dish(input, Dish.ARRAY_BUFFER);
        const stages = [];
        const matches = [];
        const nativeRecipe = new Recipe(recipe);
        await nativeRecipe.execute(dish, 0, {}, async (step, stageDish) => {
            const bytes = new Uint8Array(await boundedBytes(stageDish));
            stages.push({step, ...analyzeBytes(bytes)});
            if (crib && (crib.stage === "any" || crib.stage === step)) {
                matches.push({...matchCribBytes(bytes, crib), stage: step});
            }
        }, {gunzip: boundedGunzip});
        const output = await boundedBytes(dish);
        const bytes = new Uint8Array(output);
        let assertion = matchCribBytes(bytes, crib);
        if (crib?.stage === "any") assertion = matches.find(match => match.matched) || assertion;
        if (typeof crib?.stage === "number") {
            assertion = matches[0] || {evaluated: false, stage: crib.stage, matched: false, offset: null};
        }
        return {status: "success", output, evidence: analyzeBytes(bytes), stages, crib: assertion};
    } catch (error) {
        return failure(error);
    }
}

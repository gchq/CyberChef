/**
 * Match a bounded UTF-8 or hexadecimal byte crib.
 *
 * @param {Uint8Array} bytes
 * @param {import("./webmcpContract.mjs").Crib} [crib]
 * @returns {import("./webmcpContract.mjs").CribResult}
 */
export function matchCribBytes(bytes, crib) {
    if (!crib) return {evaluated: false};
    let needle;
    if (crib.type === "utf8" && typeof crib.value === "string" && crib.value.length > 0 && crib.value.length <= 256) {
        needle = new TextEncoder().encode(crib.value);
    } else if (crib.type === "hex" && typeof crib.value === "string" && /^(?:[0-9a-fA-F]{2}){1,128}$/.test(crib.value)) {
        needle = new Uint8Array((crib.value.match(/../g) || []).map(byte => parseInt(byte, 16)));
    } else {
        throw new Error("Crib must be up to 256 UTF-8 characters or 128 hex bytes");
    }
    const offset = crib.offset ?? 0;
    if (!Number.isSafeInteger(offset) || offset < 0) throw new Error("Invalid crib offset");
    if (offset > bytes.length) return {evaluated: true, stage: "final", offset: null, length: needle.length, matched: false};
    let found = -1;
    outer: for (let i = offset; i <= bytes.length - needle.length; i++) {
        for (let j = 0; j < needle.length; j++) {
            if (bytes[i + j] !== needle[j]) continue outer;
        }
        found = i;
        break;
    }
    return {evaluated: true, stage: "final", offset: found < 0 ? null : found, length: needle.length, matched: found >= 0};
}

/**
 * Summarize raw output bytes without decoding them for entropy calculation.
 *
 * @param {Uint8Array} bytes
 * @returns {import("./webmcpContract.mjs").ByteEvidence}
 */
export function analyzeBytes(bytes) {
    const frequencies = new Uint32Array(256);
    for (const byte of bytes) frequencies[byte]++;
    let entropy = 0;
    if (bytes.length) {
        for (const count of frequencies) {
            if (!count) continue;
            const probability = count / bytes.length;
            entropy -= probability * Math.log2(probability);
        }
    }
    let validUtf8 = true;
    try {
        const decoder = new TextDecoder("utf-8", {fatal: true});
        for (let offset = 0; offset < bytes.length; offset += 65536) {
            decoder.decode(bytes.subarray(offset, offset + 65536), {stream: true});
        }
        decoder.decode();
    } catch {
        validUtf8 = false;
    }
    return {byteLength: bytes.length, entropy, entropySampleSize: bytes.length, validUtf8, signature: Array.from(bytes.subarray(0, 16), byte => byte.toString(16).padStart(2, "0")).join("")};
}

/**
 * Keep operation identity while redacting recipe argument values.
 *
 * @param {import("./webmcpContract.mjs").RecipeStep[]} recipe
 * @returns {Object[]}
 */
export function redactRecipeArguments(recipe) {
    return recipe.map(step => ({
        op: step.op,
        argumentCount: step.args?.length || 0,
        args: "redacted",
        disabled: step.disabled,
        breakpoint: step.breakpoint
    }));
}

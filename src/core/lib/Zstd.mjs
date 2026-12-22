/**
 * Shared Zstandard module loader.
 *
 * @license Apache-2.0
 */

import { init, compress, decompress } from "@bokuweb/zstd-wasm";

let ready;

/**
 * Load the Zstandard WASM module once.
 *
 * @returns {Promise<void>}
 */
export function loadZstd() {
    if (!ready) {
        ready = init().catch(err => {
            ready = undefined;
            throw err;
        });
    }
    return ready;
}

export { compress, decompress };

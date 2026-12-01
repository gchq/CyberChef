/**
 * This script updates crypto-api package
 * It adds .mjs to local imports where its missing
 *
 * before:
 * import foo from "./bar";
 * after
 * import foo from "./bar.mjs";
 *
 */

/* eslint no-console: ["off"] */

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);

let baseDir;
try {
    baseDir = dirname(require.resolve("crypto-api/src/crypto-api.mjs"));
} catch {
    console.warn("Warning: Could not resolve crypto-api; skipping import fix.");
    process.exit(0);
}

if (!existsSync(baseDir)) {
    console.warn(`Warning: ${baseDir} does not exist; skipping crypto-api import fix.`);
    process.exit(0);
}

/**
 * Recursively walk a directory, updating import statements
 * to include ".mjs" if missing
 */
function walk(dir) {
    const entries = readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
        if (entry.name === ".git") continue;

        const fullPath = join(dir, entry.name);

        if (entry.isDirectory()) {
            walk(fullPath);
        } else if (entry.isFile()) {
            const content = readFileSync(fullPath, "utf8");

            // Add .mjs to imports if not present
            const updated = content.replace(
                /from "(\.[^"]*)";/g,
                (match, p1) => {
                    if (p1.endsWith(".mjs")) return match;
                    return `from "${p1}.mjs";`;
                }
            );

            if (updated !== content) {
                writeFileSync(fullPath, updated, "utf8");
            }
        }
    }
}

// Run the walker
walk(baseDir);

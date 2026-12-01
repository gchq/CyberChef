/**
 * This script updates snackbarjs package
 * Replaces self-closing div with standard opening div
 *
 * before:
 * <div id=snackbar-container/>
 * after:
 * <div id=snackbar-container>
 *
 */

/* eslint no-console: ["off"] */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

let filePath;
try {
    filePath = require.resolve("snackbarjs");
} catch {
    console.warn("Warning: Could not resolve snackbarjs; skipping markup fix.");
    process.exit(0);
}

if (!existsSync(filePath)) {
    console.warn(`Warning: ${filePath} does not exist; skipping snackbarjs markup fix.`);
    process.exit(0);
}

const content = readFileSync(filePath, "utf8");

// Replace self-closing div with standard opening div
const updated = content.replace(
    /<div id=snackbar-container\/>/g,
    "<div id=snackbar-container>"
);

if (updated !== content) {
    writeFileSync(filePath, updated, "utf8");
}

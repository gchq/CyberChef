/* eslint no-console: 0 */

/**
 * Regression test for issue #2976:
 * Packs CyberChef into a tarball, installs it in an empty temp directory
 * outside the repository with lifecycle scripts enabled, and verifies
 * that the Node ESM API works.
 *
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import { execFileSync, execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FIVE_MINUTES_MS = 5 * 60 * 1000;
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "..", "..");
const nodeIndexPath = path.join(repoRoot, "src", "node", "index.mjs");

if (!fs.existsSync(nodeIndexPath)) {
    console.error("src/node/index.mjs is missing; run `npm run node` first");
    process.exit(1);
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cyberchef-tarball-test-"));
const packDir = path.join(tmpDir, "pack");
const consumerDir = path.join(tmpDir, "consumer");

/**
 * Runs an npm command synchronously without triggering Node DEP0190 on Windows.
 *
 * @param {string[]} args - Command arguments.
 * @param {string} cwd - Working directory.
 * @param {number} [timeout=FIVE_MINUTES_MS] - Timeout in milliseconds.
 * @returns {string} Standard output.
 */
function runNpm(args, cwd, timeout = FIVE_MINUTES_MS) {
    const options = {
        cwd,
        encoding: "utf8",
        timeout,
        env: {
            ...process.env,
            CI: "true",
        },
        stdio: ["ignore", "pipe", "pipe"],
    };

    if (process.platform === "win32") {
        const quotedArgs = args.map(arg => `"${arg.replace(/"/g, '\\"')}"`).join(" ");
        return execSync(`npm.cmd ${quotedArgs}`, options);
    }

    return execFileSync("npm", args, options);
}

try {
    fs.mkdirSync(packDir);
    fs.mkdirSync(consumerDir);

    const packOutput = runNpm(["pack", "--pack-destination", packDir], repoRoot);
    const tarballName = packOutput.trim().split(/\r?\n/).pop();
    const tarballPath = path.join(packDir, tarballName);

    runNpm(["init", "-y"], consumerDir);
    runNpm(
        ["install", "--foreground-scripts", "--no-audit", "--no-fund", tarballPath],
        consumerDir
    );

    execFileSync(
        process.execPath,
        [
            "--input-type=module",
            "-e",
            'import assert from "node:assert/strict"; import { bake } from "cyberchef"; assert.equal((await bake("hello", "To Base64")).toString(), "aGVsbG8=")',
        ],
        {
            cwd: consumerDir,
            encoding: "utf8",
            env: {
                ...process.env,
                CI: "true",
            },
            stdio: ["ignore", "pipe", "pipe"],
        }
    );

    console.log("Tarball consumer install and bake() smoke test passed.");
} catch (err) {
    console.error(`Tarball consumer test failed: ${err.message}`);
    if (err.stdout) console.error(err.stdout);
    if (err.stderr) console.error(err.stderr);
    process.exitCode = 1;
} finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
}

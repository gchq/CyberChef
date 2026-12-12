# Agent-assisted recipe discovery

CyberChef can register six browser-native WebMCP tools for operation search, operation descriptions, session state, isolated evaluation, result inspection, and recipe proposals. In **Options → Browser agent access**, choose **Off**, **Metadata only**, or **Share content**. Metadata-only access registers the tools and redacts input contents and recipe arguments. Share content also allows bounded previews, evaluation, and result inspection. Agents may transmit information returned by the tools to their providers.

## Workspace, consent, and review

Use `cyberchef_get_session_state` to obtain the active input ID, recipe, and workspace revision. Pass that revision as `expectedRevision` when evaluating or proposing a recipe. Editor changes, input tab changes, active file replacement or removal, and recipe edits invalidate prior revisions. A snapshot waits for pending edits to reach the input worker within the call deadline.

Switching from **Share content** to **Metadata only** cancels calls that started with content permission and discards retained output. Choosing **Off** unregisters the tools, cancels active calls, and clears proposals. The setting resets to **Off** on page exit and back/forward cache restoration.

Evaluation never changes the active recipe. Submit a recipe with `cyberchef_propose_recipe` for human review. Supply its optional `resultId` to show the crib result and output size beside the rationale. The result must match the recipe and the current workspace and consent session. Proposals without a result ID appear as unevaluated. After accepting a proposal, **Options → Browser agent access → Restore previous recipe** restores the recipe you had before. Acceptance and restore both check that the workspace is still current.

## Evaluation limits

The evaluator runs From Hex, From Base64, XOR, Gunzip, Gzip, To Base64, and To Hex in a disposable worker. Recipe steps use the native `op`, `args`, `disabled`, and `breakpoint` fields. An enabled breakpoint prevents isolated evaluation. Native proposals support breakpoints.

A UTF-8 or hex crib can target the final output, any executed stage, or an individual zero-based recipe step. Its optional offset starts the search at a byte position. Stage evidence includes the byte length, entropy, UTF-8 validity, and leading bytes as a hex signature. Successful evaluations return an opaque result ID for bounded inspection.

| Limit | Value |
| --- | --- |
| Recipe length | 32 steps |
| Input | 16 MiB, checked before the input worker copies bytes |
| Intermediate and final output | 32 MiB per stage |
| Concurrent agent jobs | 2, including recipe validation |
| Tool call deadline | 5 seconds, including validation and snapshot reads |
| Output preview and inspection | 256 bytes and 4 KiB respectively |
| Retained output | 64 results or 64 MiB, with oldest results evicted first |

Isolated Gunzip uses `DecompressionStream` and cancels the stream on overflow. It returns `unavailable` when that API is missing. Native Gunzip uses CyberChef's ordinary implementation. Byte limits apply to the data passed between stages and retained for inspection. JavaScript allocations inside an operation can exceed those byte counts, so the limits do not impose a hard JavaScript heap cap.

The tools report failures using `status` values including `invalid-request`, `invalid-recipe`, `stale-revision`, `permission-denied`, `canceled`, `timeout`, `execution-error`, `resource-limit`, and `unavailable`.

## Test with Chrome

Direct `file://` URLs are unsupported by CyberChef. In Chrome for Testing `160.0.8195.19`, the local file could register WebMCP tools and run the first three fixture steps, but the worker could not load `modules/Compression.js` from disk. The full recipe worked when the same build was served over loopback. [CyberChef upstream issue #2871](https://github.com/gchq/CyberChef/issues/2871)

Run one of CyberChef’s built-in server commands from the repository root.

| Build | Command | URL |
| --- | --- | --- |
| Development with live reload | `npm start` | [http://localhost:8080](http://localhost:8080) |
| Build and serve production | `npx grunt prod connect:prod:keepalive` | [http://localhost:8000](http://localhost:8000) |
| Serve an existing production build | `npx grunt connect:prod:keepalive` | [http://localhost:8000](http://localhost:8000) |

### One-off Codex browser

Use Node.js 24 with npm, a signed-in Codex CLI, and internet access for the initial downloads.

Run this block from the repository root. It downloads Chrome for Testing and starts Codex with a browser connection for this session.

```sh
CHROME_PATH="$(npx --yes @puppeteer/browsers install chrome@stable --path "$HOME/.cache/cyberchef-webmcp" --format='{{path}}')"
codex \
  -c 'mcp_servers.cyberchef_browser.command="npx"' \
  -c "mcp_servers.cyberchef_browser.args=[\"-y\",\"chrome-devtools-mcp@latest\",\"--executablePath=$CHROME_PATH\",\"--headless=false\",\"--isolated\",\"--categoryExperimentalWebmcp\",\"--chromeArg=--enable-features=WebMCP,WebMCPTesting\",\"--no-usage-statistics\"]" \
  'Install the project dependencies if needed and build CyberChef. Start the production server as a background task, confirm it is responding, then use the cyberchef_browser MCP connection to open CyberChef at the port the server is actually listening on. Tell me when CyberChef is visible and wait for me to load the sample.'
```

The dedicated window should show CyberChef after the first browser tool call. `/mcp` showing **connected** confirms that Codex can reach the MCP server. If there is still no window, check whether Codex actually called the browser tool and inspect any error from that call. Keep Codex open during the walkthrough.

1. In the new window, load [encoded.txt](../tests/fixtures/webmcp/encoded.txt) into **Input** and set **Options → Browser agent access → Share content**. The sample should now be visible in the input pane.
2. In Codex, ask “Using `cyberchef_browser` on the open CyberChef tab, call `list_webmcp_tools` and use `execute_webmcp_tool` for all CyberChef operations. Recover the JSON containing `invoice_id`. The handoff mentions hex, Base64, and XOR with byte `0x42`. Show the evidence and leave a recipe proposal pending for my review. If discovery or execution fails, stop and report the tool error without falling back to screenshots, UI clicks, JavaScript, or shell decoding.” Look for **From Hex → From Base64 → XOR → Gunzip**, a gzip signature of `1f8b08` after XOR, and an `invoice_id` match at byte 2.
3. Review the pending proposal in the Recipe pane, then accept it. Bake the recipe and compare the result with [expected.json](../tests/fixtures/webmcp/expected.json). Save the recipe, reload it, and bake again to verify that it reproduces the same JSON.

Open **DevTools → Application → WebMCP** to confirm that **Tool activity** records evaluation and proposal calls. **Available tools** confirms only that the page registered the tools. If Codex cannot see `list_webmcp_tools` and `execute_webmcp_tool`, check the bridge's `--categoryExperimentalWebmcp` option before retrying.

### Check the tools in Chrome DevTools

1. Enable the WebMCP testing flag in Chrome or launch Chrome for Testing with `--enable-features=WebMCP,WebMCPTesting`.
2. Open CyberChef and choose **Metadata only** under **Options → Browser agent access**. Chrome DevTools lists the registered tools and schemas under **Application → WebMCP**.
3. Load `tests/fixtures/webmcp/encoded.txt` and choose **Share content** under **Options → Browser agent access**. The file contains synthetic JSON encoded through gzip, XOR with byte `0x42`, Base64, and hex.
4. Evaluate the first three steps below and look for a `1f8b08` intermediate signature. Evaluate all four with a UTF-8 crib of `invoice_id`. The final match starts at byte 2.
5. Pass the resulting ID when proposing the full recipe. Accept it in the Recipe pane, export it with **Save**, and reopen it with **Load**. A native bake should match `tests/fixtures/webmcp/expected.json` exactly.

```json
[
  {"op":"From Hex","args":["None"]},
  {"op":"From Base64","args":["A-Za-z0-9+/=",true,false]},
  {"op":"XOR","args":[{"option":"Hex","string":"42"},"Standard",false]},
  {"op":"Gunzip","args":[]}
]
```

The native Nightwatch smoke in `tests/fixtures/webmcp/native-smoke.cjs` runs this sequence and verifies browser-initiated cancellation through `document.modelContext.executeTool()`. Run it with the same local server and use a Nightwatch configuration for a WebMCP-enabled Chrome and matching ChromeDriver. The regular suite uses a mock model context for deterministic lifecycle tests. [Chrome WebMCP imperative API](https://developer.chrome.com/docs/ai/webmcp/imperative-api) and [WebMCP DevTools](https://developer.chrome.com/docs/devtools/application/webmcp).

### Verification on 2026-12-10

- The native smoke passed on Chrome for Testing and ChromeDriver `160.0.8195.19` against a local production build. Browser flags were `--headless=new --no-sandbox --use-mock-keychain --password-store=basic --disable-gpu --enable-features=WebMCP,WebMCPTesting`. The smoke verified native cancellation, a failed crib trial, an intermediate gzip signature, a match for `invoice_id` at byte 2, evidence-linked review, a 57-byte exact match after native export and reopen, and output revocation.
- The immediate-edit regression failed against the pre-fix build at the assertion that the workspace revision changes synchronously.
- `npm test` passed all 293 Node API tests and 2,327 operation tests. Targeted ESLint and TypeScript `checkJs` passed for the contract modules. `npm run build` built and packaged the minified production bundle used by the browser tests.
- The full Nightwatch suite passed 2,239 assertions against that production bundle on Chrome for Testing `152.0.7977.82` with ChromeDriver `152.0.7977.75`. Browser flags were `--headless=new --no-sandbox --use-mock-keychain --password-store=basic --disable-gpu`.

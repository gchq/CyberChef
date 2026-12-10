# Agent-assisted recipe discovery (experimental)

CyberChef can optionally expose operation search, operation descriptions, session metadata, isolated recipe evaluation, bounded result inspection, and recipe proposals through the browser's WebMCP API. Enable **Agent access** in the Recipe pane to register tools. **Share content** is a separate permission required for evaluation and inspection. Metadata-only session results redact recipe argument values; content-enabled results include the actual recipe and a bounded input preview. An agent may transmit any returned information to its provider; the integration itself does not send network requests.

Disabling access unregisters tools and aborts active evaluation jobs. Proposed recipes are shown for human review and only applied when the user accepts them against the unchanged workspace revision. The evaluator runs in a disposable worker and currently permits only From Hex, From Base64, XOR, Gunzip, Gzip, To Base64, and To Hex. It supports final-result, any executed stage, or a selected zero-based step for UTF-8 and hex cribs. Stage observations follow recipe execution order; flow-control operations, regex cribs, and Magic adaptation are not supported. Limits are 32 recipe steps, 16 MiB input, 32 MiB output, five seconds per evaluation, 256 bytes of preview, 4 KiB per inspection, and 64 retained results.

The fixture in `tests/fixtures/webmcp/` is synthetic. It was generated independently using Node's `zlib`: JSON is gzip-compressed, XORed with byte `0x42`, Base64-encoded, then hex-encoded. Its reverse recipe is:

```json
[
  {"op":"From Hex","args":["None"]},
  {"op":"From Base64","args":["A-Za-z0-9+/=",true,false]},
  {"op":"XOR","args":[{"option":"Hex","string":"42"},"Standard",false]},
  {"op":"Gunzip","args":[]}
]
```

Tool availability depends on a browser implementing the current WebMCP draft. Unsupported browsers retain normal CyberChef behavior without registering tools.

## Verification coverage

The Node suite checks byte offsets, malformed hex cribs, native ingredient
validation, and the decoded fixture. The browser mock checks registration,
metadata redaction, proposal acceptance and revert, stale proposals, and
removal of registered tools when access is disabled.

Coverage gaps include cancellation during evaluation, worker timeouts,
boundary-sized inputs and outputs, large binary round trips, malformed recipe
payloads at the tool boundary, result inspection after content revocation,
duplicate or failed registration, unsupported-browser controls, and content
revocation while an evaluation is in flight.

The output limit is checked after execution. Decompression and intermediate
stages can allocate more memory before the check runs. Batch evaluation and
experiment history are deferred.

## Develop and test in Chrome

1. Enable `chrome://flags/#enable-webmcp-testing` in a local Chrome profile and restart Chrome.
2. Serve CyberChef on localhost or HTTPS. Open CyberChef and enable **Agent access**.
3. In Chrome DevTools, open **Application → WebMCP** to inspect tools, schemas, calls, and responses.
4. Load the synthetic fixture before enabling **Share content** for an agent test.

Chrome offers an origin trial for hosted evaluation. Local development can use
the testing flag. See [Chrome's WebMCP setup guide](https://developer.chrome.com/docs/ai/webmcp)
and [DevTools WebMCP documentation](https://developer.chrome.com/docs/devtools/application/webmcp).

For repeatable integration tests, use `document.modelContext.getTools()` and
`executeTool()` in a browser harness. To test whether a model chooses and
sequences tools from a natural-language request, use Chrome's optional Model
Context Tool Inspector or Example Agentic Chrome Extension with the synthetic
fixture. Those extensions are development clients. CyberChef exposes tools
through the browser API with no extension dependency. See
[Chrome's agent-testing guidance](https://developer.chrome.com/docs/ai/webmcp#imitate-an-agent-to-test-your-tools).

A Nightwatch smoke test used headless Chrome for Testing 152.0.7977.82 with
`--enable-features=WebMCP,WebMCPTesting` against a localhost build with
minification and compression disabled. The test called the native browser API
directly, without a model or extension. It discovered six tools after opt-in,
confirmed inspection was denied before content sharing, and matched
`invoice_id` at byte offset 2 on the final output. Evaluation left the active
recipe empty. After human acceptance, a normal Bake returned the exact fixture
JSON. Disabling access removed all six tools.

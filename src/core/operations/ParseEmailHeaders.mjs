/**
 * @author Soumyad2003 [somuseal21@gmail.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import OperationError from "../errors/OperationError.mjs";
import { fromBase64 } from "../lib/Base64.mjs";
import { objToTable } from "../lib/Protocol.mjs";

const MAX_HEADERS = 2000;
const FIELD_NAME_REGEX = /^[\x21-\x39\x3b-\x7e]+$/;
const ENCODED_WORD_REGEX = /=\?([^?\s]+)\?([BbQq])\?([^?\s]*)\?=/g;
const ADJACENT_ENCODED_WORDS_REGEX = /(\?=)[ \t]+(=\?)/g;
const RECEIVED_KEYWORDS = new Set(["from", "by", "via", "with", "id", "for"]);

/**
 * Parse Email Headers operation
 */
class ParseEmailHeaders extends Operation {

    /**
     * ParseEmailHeaders constructor
     */
    constructor() {
        super();

        this.name = "Parse Email Headers";
        this.module = "Default";
        this.description = "Parses RFC 822 / RFC 5322 email headers into structured JSON and a tabular view, including header unfolding, RFC 2047 encoded-word decoding, Received relay hop timing analysis, and authentication summary.";
        this.infoURL = "https://wikipedia.org/wiki/Email#Header_fields";
        this.inputType = "string";
        this.outputType = "json";
        this.presentType = "html";
        this.args = [
            {
                name: "Parse Received hops",
                type: "boolean",
                value: true
            },
            {
                name: "Decode RFC 2047 headers",
                type: "boolean",
                value: true
            },
            {
                name: "Include message body",
                type: "boolean",
                value: false
            }
        ];
    }

    /**
     * @param {string} input
     * @param {Object[]} args
     * @returns {Object}
     */
    run(input, args) {
        const [parseReceivedHops, decodeEncodedWords, includeBody] = args;

        if (!input || !input.trim()) {
            return {};
        }

        const normalised = input.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
        const separatorIndex = normalised.indexOf("\n\n");
        const rawHeaderBlock = separatorIndex === -1 ? normalised : normalised.slice(0, separatorIndex);
        const body = separatorIndex === -1 ? "" : normalised.slice(separatorIndex + 2);

        const unfoldedLines = this.unfoldHeaderLines(rawHeaderBlock);
        const headers = Object.create(null);
        const canonicalLookup = new Map();
        let headerCount = 0;

        for (const line of unfoldedLines) {
            if (!line.trim()) {
                continue;
            }

            if (headerCount >= MAX_HEADERS) {
                throw new OperationError(`Header limit exceeded (maximum ${MAX_HEADERS} headers).`);
            }

            const colonIndex = line.indexOf(":");
            if (colonIndex <= 0) {
                throw new OperationError(`Malformed header line (missing colon): "${line.slice(0, 80)}"`);
            }

            const rawName = line.slice(0, colonIndex).trim();
            if (!FIELD_NAME_REGEX.test(rawName)) {
                throw new OperationError(`Invalid RFC 5322 header field name: "${rawName.slice(0, 80)}"`);
            }

            let value = line.slice(colonIndex + 1).trim();
            if (decodeEncodedWords) {
                value = this.decodeRfc2047(value);
            }

            const lowerName = rawName.toLowerCase();
            const key = canonicalLookup.has(lowerName) ? canonicalLookup.get(lowerName) : rawName;
            if (!canonicalLookup.has(lowerName)) {
                canonicalLookup.set(lowerName, key);
            }

            if (Object.prototype.hasOwnProperty.call(headers, key)) {
                if (Array.isArray(headers[key])) {
                    headers[key].push(value);
                } else {
                    headers[key] = [headers[key], value];
                }
            } else {
                headers[key] = value;
            }

            headerCount++;
        }

        if (headerCount === 0) {
            throw new OperationError("No valid RFC 822 headers found.");
        }

        const result = Object.create(null);
        const summary = this.buildSummary(headers, canonicalLookup);
        if (Object.keys(summary).length > 0) {
            result.Summary = summary;
        }

        if (parseReceivedHops && canonicalLookup.has("received")) {
            const receivedKey = canonicalLookup.get("received");
            const receivedValues = Array.isArray(headers[receivedKey]) ?
                headers[receivedKey] :
                [headers[receivedKey]];
            const hops = this.parseReceivedChain(receivedValues);
            if (hops.length > 0) {
                result["Received Hops"] = hops;
            }
        }

        result.Headers = headers;

        if (includeBody && separatorIndex !== -1) {
            result.Body = body;
        }

        return result;
    }

    /**
     * Unfolds RFC 5322 multi-line headers where continuation lines start with space or tab.
     *
     * @param {string} headerBlock
     * @returns {string[]}
     */
    unfoldHeaderLines(headerBlock) {
        const rawLines = headerBlock.split("\n");
        const unfolded = [];

        for (const line of rawLines) {
            if ((line.startsWith(" ") || line.startsWith("\t")) && unfolded.length > 0) {
                unfolded[unfolded.length - 1] += " " + line.trim();
            } else {
                unfolded.push(line);
            }
        }

        return unfolded;
    }

    /**
     * Decodes RFC 2047 encoded words (=?charset?B|Q?text?=) in a header value.
     *
     * @param {string} value
     * @returns {string}
     */
    decodeRfc2047(value) {
        if (!value.includes("=?")) {
            return value;
        }

        const collapsed = value.replace(ADJACENT_ENCODED_WORDS_REGEX, "$1$2");

        return collapsed.replace(ENCODED_WORD_REGEX, (match, charset, encoding, text) => {
            try {
                let bytes;
                if (encoding.toUpperCase() === "B") {
                    bytes = new Uint8Array(fromBase64(text, undefined, "byteArray"));
                } else {
                    bytes = this.decodeQuotedPrintableWord(text);
                }
                return this.decodeBytesWithCharset(bytes, charset);
            } catch (err) {
                return match;
            }
        });
    }

    /**
     * Decodes an RFC 2047 Q-encoded payload into raw bytes.
     *
     * @param {string} text
     * @returns {Uint8Array}
     */
    decodeQuotedPrintableWord(text) {
        const bytes = [];
        for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            if (ch === "_") {
                bytes.push(0x20);
            } else if (ch === "=" && i + 2 < text.length) {
                const hex = text.slice(i + 1, i + 3);
                const parsed = parseInt(hex, 16);
                if (!Number.isNaN(parsed) && /^[0-9a-fA-F]{2}$/.test(hex)) {
                    bytes.push(parsed);
                    i += 2;
                } else {
                    bytes.push(ch.charCodeAt(0));
                }
            } else {
                bytes.push(ch.charCodeAt(0));
            }
        }
        return new Uint8Array(bytes);
    }

    /**
     * Decodes a byte array using TextDecoder, falling back to UTF-8 for unknown charsets.
     *
     * @param {Uint8Array} bytes
     * @param {string} charset
     * @returns {string}
     */
    decodeBytesWithCharset(bytes, charset) {
        try {
            return new TextDecoder(charset, { fatal: false }).decode(bytes);
        } catch (err) {
            return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
        }
    }

    /**
     * Builds a concise summary of key email metadata and authentication results.
     *
     * @param {Object} headers
     * @param {Map<string, string>} canonicalLookup
     * @returns {Object}
     */
    buildSummary(headers, canonicalLookup) {
        const summary = Object.create(null);
        const keyFields = [
            ["from", "From"],
            ["to", "To"],
            ["cc", "Cc"],
            ["subject", "Subject"],
            ["date", "Date"],
            ["message-id", "Message-ID"],
            ["return-path", "Return-Path"]
        ];

        for (const [lowerKey, displayName] of keyFields) {
            if (canonicalLookup.has(lowerKey)) {
                const val = headers[canonicalLookup.get(lowerKey)];
                summary[displayName] = Array.isArray(val) ? val[0] : val;
            }
        }

        if (canonicalLookup.has("authentication-results")) {
            const authRaw = headers[canonicalLookup.get("authentication-results")];
            const authText = Array.isArray(authRaw) ? authRaw.join("; ") : authRaw;
            const authResults = this.extractAuthSummary(authText);
            if (Object.keys(authResults).length > 0) {
                summary.Authentication = authResults;
            }
        }

        return summary;
    }

    /**
     * Extracts SPF, DKIM, and DMARC status tokens from Authentication-Results headers.
     *
     * @param {string} authText
     * @returns {Object}
     */
    extractAuthSummary(authText) {
        const auth = Object.create(null);
        const mechanisms = [
            ["spf", "SPF"],
            ["dkim", "DKIM"],
            ["dmarc", "DMARC"]
        ];

        for (const [token, label] of mechanisms) {
            const regex = new RegExp(`\\b${token}\\s*=\\s*([a-zA-Z0-9_-]+)`, "i");
            const match = authText.match(regex);
            if (match) {
                auth[label] = match[1].toLowerCase();
            }
        }

        return auth;
    }

    /**
     * Parses Received headers in chronological order (oldest hop first) with hop delays.
     *
     * @param {string[]} receivedHeaders
     * @returns {Object[]}
     */
    parseReceivedChain(receivedHeaders) {
        const chronological = [...receivedHeaders].reverse();
        const hops = [];
        let previousTimeMs = null;

        for (let i = 0; i < chronological.length; i++) {
            const parsed = this.parseSingleReceived(chronological[i], i + 1);

            if (parsed.timestampMs !== null) {
                if (previousTimeMs !== null) {
                    const deltaSeconds = Math.round((parsed.timestampMs - previousTimeMs) / 1000);
                    parsed.entry["Delay (s)"] = deltaSeconds;
                } else {
                    parsed.entry["Delay (s)"] = 0;
                }
                previousTimeMs = parsed.timestampMs;
            }

            hops.push(parsed.entry);
        }

        return hops;
    }

    /**
     * Parses a single Received header value into structured clauses and timestamp.
     *
     * @param {string} rawValue
     * @param {number} hopNumber
     * @returns {{entry: Object, timestampMs: number|null}}
     */
    parseSingleReceived(rawValue, hopNumber) {
        const entry = Object.create(null);
        entry.Hop = hopNumber;

        const lastSemicolon = rawValue.lastIndexOf(";");
        let clausePart = rawValue;
        let timestampRaw = "";
        let timestampMs = null;

        if (lastSemicolon !== -1) {
            clausePart = rawValue.slice(0, lastSemicolon).trim();
            timestampRaw = rawValue.slice(lastSemicolon + 1).trim();
            const cleanedDate = timestampRaw.replace(/\([^)]*\)/g, "").trim();
            const parsedMs = Date.parse(cleanedDate);
            if (!Number.isNaN(parsedMs)) {
                timestampMs = parsedMs;
            }
        }

        const clauses = this.extractReceivedClauses(clausePart);
        const clauseDisplayMap = [
            ["from", "From"],
            ["by", "By"],
            ["via", "Via"],
            ["with", "With"],
            ["id", "ID"],
            ["for", "For"]
        ];

        for (const [key, label] of clauseDisplayMap) {
            if (clauses.has(key)) {
                entry[label] = clauses.get(key);
            }
        }

        if (timestampRaw) {
            entry.Timestamp = timestampRaw;
        }

        return { entry, timestampMs };
    }

    /**
     * Extracts RFC 5321 Received clauses (from, by, via, with, id, for) outside parenthesised comments.
     *
     * @param {string} clausePart
     * @returns {Map<string, string>}
     */
    extractReceivedClauses(clausePart) {
        const clauses = new Map();
        const tokens = this.tokeniseIgnoringComments(clausePart);
        let currentKey = null;
        let currentValues = [];

        for (const token of tokens) {
            const lower = token.toLowerCase();
            if (RECEIVED_KEYWORDS.has(lower) && !clauses.has(lower)) {
                if (currentKey && currentValues.length > 0) {
                    clauses.set(currentKey, currentValues.join(" "));
                }
                currentKey = lower;
                currentValues = [];
            } else if (currentKey) {
                currentValues.push(token);
            }
        }

        if (currentKey && currentValues.length > 0) {
            clauses.set(currentKey, currentValues.join(" "));
        }

        return clauses;
    }

    /**
     * Splits text on whitespace while keeping parenthesised comments intact as single tokens.
     *
     * @param {string} text
     * @returns {string[]}
     */
    tokeniseIgnoringComments(text) {
        const tokens = [];
        let current = "";
        let parenDepth = 0;

        for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            if (ch === "(") {
                parenDepth++;
                current += ch;
            } else if (ch === ")" && parenDepth > 0) {
                parenDepth--;
                current += ch;
            } else if ((ch === " " || ch === "\t") && parenDepth === 0) {
                if (current) {
                    tokens.push(current);
                    current = "";
                }
            } else {
                current += ch;
            }
        }

        if (current) {
            tokens.push(current);
        }

        return tokens;
    }

    /**
     * Displays the parsed email headers in a tabular style matching Parse IPv4 header / Parse UDP.
     *
     * @param {Object} data
     * @returns {html}
     */
    present(data) {
        if (!data || Object.keys(data).length === 0) {
            return "";
        }
        return objToTable(data);
    }
}

export default ParseEmailHeaders;

/**
 * @author n1474335 [n1474335@gmail.com]
 * @copyright Crown Copyright 2016
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";

/**
 * XML Beautify operation
 */
class XMLBeautify extends Operation {

    /**
     * XMLBeautify constructor
     */
    constructor() {
        super();

        this.name = "XML Beautify";
        this.module = "Code";
        this.description = "Indents and prettifies eXtensible Markup Language (XML) code.";
        this.inputType = "string";
        this.outputType = "string";
        this.args = [
            {
                "name": "Indent string",
                "type": "binaryShortString",
                "value": "\\t"
            }
        ];
    }

    /**
     * @param {string} input
     * @param {Object[]} args
     * @returns {string}
     */
    run(input, args) {
        const indentStr = args[0] || "    ";
        return this.beautifyXML(input, indentStr);
    }

    /**
     * Indents and formats an XML string, tracking split opening tags so that
     * indentation depth is restored when a self-closing tag ends after an
     * xmlns attribute.
     *
     * @param {string} text
     * @param {string} step
     * @returns {string}
     */
    beautifyXML(text, step) {
        const tokens = text.replace(/>\s{0,}</g, "><")
            .replace(/</g, "~::~<")
            .replace(/\s*xmlns:/g, "~::~xmlns:")
            .replace(/\s*xmlns=/g, "~::~xmlns=")
            .split("~::~");
        const len = tokens.length;
        const indent = level => "\n" + step.repeat(Math.max(0, level));

        let inComment = false;
        let inOpenTag = false;
        let deep = 0;
        let str = "";

        for (let i = 0; i < len; i++) {
            const token = tokens[i];
            // start comment or <![CDATA[...]]> or <!DOCTYPE
            if (token.search(/<!/) > -1) {
                str += indent(deep) + token;
                inComment = true;
                inOpenTag = false;
                // end comment or <![CDATA[...]]>
                if (token.search(/-->/) > -1 || token.search(/\]>/) > -1 || token.search(/!DOCTYPE/) > -1) {
                    inComment = false;
                }
            } else if (token.search(/-->/) > -1 || token.search(/\]>/) > -1) {
                // end comment or <![CDATA[...]]>
                str += token;
                inComment = false;
            } else if (
                i > 0 &&
                /^<\w/.test(tokens[i - 1]) &&
                /^<\/\w/.test(token) &&
                /^<[\w:\-.,]+/.exec(tokens[i - 1])[0] === /^<\/[\w:\-.,]+/.exec(token)[0].replace("/", "")
            ) {
                // <tag></tag>
                str += token;
                if (!inComment) {
                    deep = Math.max(0, deep - 1);
                    inOpenTag = false;
                }
            } else if (token.search(/<\w/) > -1 && token.search(/<\//) === -1 && token.search(/\/>/) === -1) {
                // <tag> or start of a tag split before xmlns
                if (!inComment) {
                    str += indent(deep++) + token;
                    inOpenTag = !token.includes(">");
                } else {
                    str += token;
                }
            } else if (token.search(/<\w/) > -1 && token.search(/<\//) > -1) {
                // <tag>...</tag>
                str += !inComment ? indent(deep) + token : token;
                if (!inComment) inOpenTag = false;
            } else if (token.search(/<\//) > -1) {
                // </tag>
                if (!inComment) {
                    deep = Math.max(0, deep - 1);
                    str += indent(deep) + token;
                    inOpenTag = false;
                } else {
                    str += token;
                }
            } else if (token.search(/\/>/) > -1) {
                // <tag/> or closing xmlns fragment of a split self-closing tag
                if (!inComment) {
                    str += indent(deep) + token;
                    if (inOpenTag && !token.startsWith("<")) {
                        deep = Math.max(0, deep - 1);
                    }
                    inOpenTag = false;
                } else {
                    str += token;
                }
            } else if (token.search(/<\?/) > -1) {
                // <?xml ... ?>
                str += indent(deep) + token;
                inOpenTag = false;
            } else if (token.search(/xmlns:/) > -1 || token.search(/xmlns=/) > -1) {
                // xmlns
                str += indent(deep) + token;
                if (!inComment && token.includes(">")) {
                    inOpenTag = false;
                }
            } else {
                str += token;
            }
        }

        return str[0] === "\n" ? str.slice(1) : str;
    }

}

export default XMLBeautify;

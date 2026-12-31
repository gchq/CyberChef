/**
 * XMLBeautify tests.
 *
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */
import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "XML Beautify: self-closing element with xmlns and extra whitespace (issue #2501)",
        input: "<a>\n    <b        xmlns=\"foo\" />\n</a>",
        expectedOutput: [
            "<a>",
            "\t<b",
            "\t\txmlns=\"foo\" />",
            "</a>"
        ].join("\n"),
        recipeConfig: [
            {
                op: "XML Beautify",
                args: ["\\t"]
            }
        ]
    },
    {
        name: "XML Beautify: self-closing element with xmlns and normal spacing",
        input: "<a><b xmlns=\"foo\" /><c>bar</c></a>",
        expectedOutput: [
            "<a>",
            "\t<b",
            "\t\txmlns=\"foo\" />",
            "\t<c>bar</c>",
            "</a>"
        ].join("\n"),
        recipeConfig: [
            {
                op: "XML Beautify",
                args: ["\\t"]
            }
        ]
    },
    {
        name: "XML Beautify: self-closing element with multiple attributes including xmlns",
        input: "<a><b id=\"1\" xmlns=\"foo\" xmlns:ns=\"bar\" name=\"baz\" /></a>",
        expectedOutput: [
            "<a>",
            "\t<b id=\"1\"",
            "\t\txmlns=\"foo\"",
            "\t\txmlns:ns=\"bar\" name=\"baz\" />",
            "</a>"
        ].join("\n"),
        recipeConfig: [
            {
                op: "XML Beautify",
                args: ["\\t"]
            }
        ]
    },
    {
        name: "XML Beautify: nested opening and closing elements with xmlns",
        input: "<a xmlns=\"foo\"><b xmlns:ns=\"bar\"><c>text</c></b></a>",
        expectedOutput: [
            "<a",
            "\txmlns=\"foo\">",
            "\t<b",
            "\t\txmlns:ns=\"bar\">",
            "\t\t<c>text</c>",
            "\t</b>",
            "</a>"
        ].join("\n"),
        recipeConfig: [
            {
                op: "XML Beautify",
                args: ["\\t"]
            }
        ]
    },
]);

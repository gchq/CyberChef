/**
 * Syntax highlighter tests.
 *
 * @author lzandman
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */
import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        "name": "Syntax highlighter: explicit language",
        "input": "var a = [4,5,6]",
        "expectedOutput": "<span class=\"hljs-keyword\">var</span> a = [<span class=\"hljs-number\">4</span>,<span class=\"hljs-number\">5</span>,<span class=\"hljs-number\">6</span>]",
        "recipeConfig": [
            {
                "op": "Syntax highlighter",
                "args": ["javascript"],
            },
        ],
    },
    {
        "name": "Syntax highlighter: explicit language, input is escaped",
        "input": "var a = \"<b>\" && 1",
        "expectedOutput": "<span class=\"hljs-keyword\">var</span> a = <span class=\"hljs-string\">&quot;&lt;b&gt;&quot;</span> &amp;&amp; <span class=\"hljs-number\">1</span>",
        "recipeConfig": [
            {
                "op": "Syntax highlighter",
                "args": ["javascript"],
            },
        ],
    },
    {
        "name": "Syntax highlighter: explicit language, illegal syntax is ignored",
        "input": "{\"a\": 1} this is not JSON",
        "expectedMatch": /^<span class="hljs-punctuation">\{<\/span><span class="hljs-attr">&quot;a&quot;<\/span>.* this is not JSON$/,
        "recipeConfig": [
            {
                "op": "Syntax highlighter",
                "args": ["json"],
            },
        ],
    },
    {
        "name": "Syntax highlighter: auto detect",
        "input": "<!DOCTYPE html>\n<html>\n<body>\n<p class=\"a\">Hello</p>\n</body>\n</html>",
        "expectedMatch": /<span class="hljs-name">html<\/span>/,
        "recipeConfig": [
            {
                "op": "Syntax highlighter",
                "args": ["auto detect"],
            },
        ],
    },
    {
        "name": "Syntax highlighter: empty input",
        "input": "",
        "expectedOutput": "",
        "recipeConfig": [
            {
                "op": "Syntax highlighter",
                "args": ["auto detect"],
            },
        ],
    },
]);

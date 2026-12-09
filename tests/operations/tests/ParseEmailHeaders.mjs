/**
 * ParseEmailHeaders tests.
 *
 * @author Soumyad2003 [somuseal21@gmail.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "Parse Email Headers: Basic RFC 822 headers",
        input: "From: Alice <alice@example.com>\r\nTo: Bob <bob@example.com>\r\nDate: Tue, 08 Dec 2026 10:15:30 +0000\r\nSubject: Hello World\r\nMessage-ID: <1234@example.com>\r\n\r\nBody text here.",
        expectedOutput: JSON.stringify({
            Summary: {
                From: "Alice <alice@example.com>",
                To: "Bob <bob@example.com>",
                Subject: "Hello World",
                Date: "Tue, 08 Dec 2026 10:15:30 +0000",
                "Message-ID": "<1234@example.com>"
            },
            Headers: {
                From: "Alice <alice@example.com>",
                To: "Bob <bob@example.com>",
                Date: "Tue, 08 Dec 2026 10:15:30 +0000",
                Subject: "Hello World",
                "Message-ID": "<1234@example.com>"
            }
        }),
        recipeConfig: [
            {
                op: "Parse Email Headers",
                args: [true, true, false]
            },
            {
                op: "JSON Minify",
                args: []
            }
        ]
    },
    {
        name: "Parse Email Headers: Folded multi-line headers and body inclusion",
        input: "Subject: This is a\r\n folded subject\r\n\twith tabs\r\nFrom: sender@example.com\r\n\r\nLine 1\r\nLine 2",
        expectedOutput: JSON.stringify({
            Summary: {
                From: "sender@example.com",
                Subject: "This is a folded subject with tabs"
            },
            Headers: {
                Subject: "This is a folded subject with tabs",
                From: "sender@example.com"
            },
            Body: "Line 1\nLine 2"
        }),
        recipeConfig: [
            {
                op: "Parse Email Headers",
                args: [true, true, true]
            },
            {
                op: "JSON Minify",
                args: []
            }
        ]
    },
    {
        name: "Parse Email Headers: Received hop chain, delays, and authentication summary",
        input: [
            "Received: from relay2.example.net (relay2.example.net [198.51.100.2])",
            " by mx.example.com with ESMTPS id ABC123",
            " for <bob@example.com>; Tue, 08 Dec 2026 10:15:45 +0000",
            "Received: from client.example.org ([203.0.113.5])",
            " by relay2.example.net with SMTP id XYZ789; Tue, 08 Dec 2026 10:15:30 +0000",
            "Authentication-Results: mx.example.com; spf=pass; dkim=pass; dmarc=pass",
            "From: alice@example.org"
        ].join("\n"),
        expectedOutput: JSON.stringify({
            Summary: {
                From: "alice@example.org",
                Authentication: {
                    SPF: "pass",
                    DKIM: "pass",
                    DMARC: "pass"
                }
            },
            "Received Hops": [
                {
                    Hop: 1,
                    From: "client.example.org ([203.0.113.5])",
                    By: "relay2.example.net",
                    With: "SMTP",
                    ID: "XYZ789",
                    Timestamp: "Tue, 08 Dec 2026 10:15:30 +0000",
                    "Delay (s)": 0
                },
                {
                    Hop: 2,
                    From: "relay2.example.net (relay2.example.net [198.51.100.2])",
                    By: "mx.example.com",
                    With: "ESMTPS",
                    ID: "ABC123",
                    For: "<bob@example.com>",
                    Timestamp: "Tue, 08 Dec 2026 10:15:45 +0000",
                    "Delay (s)": 15
                }
            ],
            Headers: {
                Received: [
                    "from relay2.example.net (relay2.example.net [198.51.100.2]) by mx.example.com with ESMTPS id ABC123 for <bob@example.com>; Tue, 08 Dec 2026 10:15:45 +0000",
                    "from client.example.org ([203.0.113.5]) by relay2.example.net with SMTP id XYZ789; Tue, 08 Dec 2026 10:15:30 +0000"
                ],
                "Authentication-Results": "mx.example.com; spf=pass; dkim=pass; dmarc=pass",
                From: "alice@example.org"
            }
        }),
        recipeConfig: [
            {
                op: "Parse Email Headers",
                args: [true, true, false]
            },
            {
                op: "JSON Minify",
                args: []
            }
        ]
    },
    {
        name: "Parse Email Headers: RFC 2047 Base64 and Q-encoding decoding",
        input: "Subject: =?UTF-8?B?SGVsbG8gV29ybGQ=?= =?UTF-8?Q?_Caf=C3=A9?=",
        expectedOutput: JSON.stringify({
            Summary: {
                Subject: "Hello World Café"
            },
            Headers: {
                Subject: "Hello World Café"
            }
        }),
        recipeConfig: [
            {
                op: "Parse Email Headers",
                args: [true, true, false]
            },
            {
                op: "JSON Minify",
                args: []
            }
        ]
    },
    {
        name: "Parse Email Headers: Prototype pollution header names handled safely",
        input: "__proto__: safe\nconstructor: safe2\nFrom: user@example.com",
        expectedOutput: "{\"Summary\":{\"From\":\"user@example.com\"},\"Headers\":{\"__proto__\":\"safe\",\"constructor\":\"safe2\",\"From\":\"user@example.com\"}}",
        recipeConfig: [
            {
                op: "Parse Email Headers",
                args: [true, true, false]
            },
            {
                op: "JSON Minify",
                args: []
            }
        ]
    },
    {
        name: "Parse Email Headers: HTML presentation escapes XSS payloads",
        input: "Subject: <script>alert(1)</script>",
        expectedMatch: /&lt;script&gt;alert\(1\)&lt;\/script&gt;/,
        recipeConfig: [
            {
                op: "Parse Email Headers",
                args: [true, true, false]
            }
        ]
    },
    {
        name: "Parse Email Headers: Malformed header throws OperationError",
        input: "This line has no colon",
        expectedOutput: "Malformed header line (missing colon): \"This line has no colon\"",
        recipeConfig: [
            {
                op: "Parse Email Headers",
                args: [true, true, false]
            },
            {
                op: "JSON Minify",
                args: []
            }
        ]
    },
    {
        name: "Parse Email Headers: Empty input returns empty JSON object",
        input: "",
        expectedOutput: "{}",
        recipeConfig: [
            {
                op: "Parse Email Headers",
                args: [true, true, false]
            },
            {
                op: "JSON Minify",
                args: []
            }
        ]
    }
]);

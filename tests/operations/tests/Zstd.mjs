/**
 * Zstd tests.
 *
 * @author Leon Zandman [leon@wirwar.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */
import TestRegister from "../../lib/TestRegister.mjs";

TestRegister.addTests([
    {
        name: "Zstd compress & decompress: string",
        input: "The cat sat on the mat.",
        expectedOutput: "The cat sat on the mat.",
        recipeConfig: [
            {
                op: "Zstd Compress",
                args: ["3"]
            },
            {
                op: "Zstd Decompress",
                args: []
            }
        ]
    },
    {
        // Generated using: printf 'The cat sat on the mat.' > a; zstd -3 --no-check a; xxd -p a.zst | tr -d '\n'
        name: "Zstd compress: level 3",
        input: "The cat sat on the mat.",
        expectedOutput: "28b52ffd2017b900005468652063617420736174206f6e20746865206d61742e",
        recipeConfig: [
            {
                op: "Zstd Compress",
                args: ["3"]
            },
            {
                op: "To Hex",
                args: ["None", 0]
            }
        ]
    },
    {
        // Generated using: printf 'The cat sat on the mat.' > a; zstd -3 --no-check a; xxd -p a.zst | tr -d '\n'
        name: "Zstd decompress: known vector",
        input: "28b52ffd2017b900005468652063617420736174206f6e20746865206d61742e",
        expectedOutput: "The cat sat on the mat.",
        recipeConfig: [
            {
                op: "From Hex",
                args: ["None"]
            },
            {
                op: "Zstd Decompress",
                args: []
            }
        ]
    },
    {
        name: "Zstd compress & decompress: level 1",
        input: "The cat sat on the mat.",
        expectedOutput: "The cat sat on the mat.",
        recipeConfig: [
            {
                op: "Zstd Compress",
                args: ["1"]
            },
            {
                op: "Zstd Decompress",
                args: []
            }
        ]
    },
    {
        name: "Zstd compress & decompress: level 22",
        input: "The cat sat on the mat.",
        expectedOutput: "The cat sat on the mat.",
        recipeConfig: [
            {
                op: "Zstd Compress",
                args: ["22"]
            },
            {
                op: "Zstd Decompress",
                args: []
            }
        ]
    },
    {
        name: "Zstd compress: empty input error",
        input: "",
        expectedOutput: "Please provide an input.",
        recipeConfig: [
            {
                op: "Zstd Compress",
                args: ["3"]
            }
        ]
    },
    {
        name: "Zstd decompress: empty input error",
        input: "",
        expectedOutput: "Please provide an input.",
        recipeConfig: [
            {
                op: "Zstd Decompress",
                args: []
            }
        ]
    },
    {
        // A frame written by a streaming compressor carries no decompressed size in
        // its header, so the size has to be worked out from the framing instead.
        // Generated using: node -e "process.stdout.write('The cat sat on the mat. '.repeat(90000))" | zstd -3 -c | xxd -p | tr -d '\n'
        // The expected output is the SHA2-256 of the 2,160,000 decompressed bytes.
        name: "Zstd decompress: streamed frame over 1MiB with no content size",
        input: "28b52ffd0458040100c05468652063617420736174206f6e20746865206d61742e20010094ff6f3ec74c000008730100fcff3910024c000008680100fcff3910024c000008540100fcff3910024c000008730100fcff3910024c000008680100fcff3910024c000008540100fcff3910024c000008730100fcff3910024c000008680100fcff3910024c000008540100fcff3910024c000008730100fcff3910024c000008680100fcff3910024c000008540100fcff3910024c000008730100fcff3910024c000008680100fcff3910024c000008540100fcff3910024d0000087301007c751d0801a6b69191",
        expectedOutput: "4c34ddbd251cb7e3b7a40cb6216e7eb9e2e6bd20051e5916e9deb120c89a5432",
        recipeConfig: [
            {
                op: "From Hex",
                args: ["None"]
            },
            {
                op: "Zstd Decompress",
                args: []
            },
            {
                op: "SHA2",
                args: ["256", 64, 160]
            }
        ]
    },
    {
        // Generated using: printf abc > a; printf defgh > b; zstd -3 a b; cat a.zst b.zst | xxd -p | tr -d '\n'
        name: "Zstd decompress: concatenated frames",
        input: "28b52ffd2403190000616263990977ad28b52ffd24052900006465666768592dbf54",
        expectedOutput: "abcdefgh",
        recipeConfig: [
            {
                op: "From Hex",
                args: ["None"]
            },
            {
                op: "Zstd Decompress",
                args: []
            }
        ]
    },
    {
        // Generated using: { printf abc | zstd -3 -c; printf def | zstd -3 -c; } | xxd -p | tr -d '\n'
        name: "Zstd decompress: concatenated frames with no content size",
        input: "28b52ffd0458190000616263990977ad28b52ffd0458190000646566a8d553db",
        expectedOutput: "abcdef",
        recipeConfig: [
            {
                op: "From Hex",
                args: ["None"]
            },
            {
                op: "Zstd Decompress",
                args: []
            }
        ]
    },
    {
        // A skippable frame holding the four bytes 'meta', followed by a data frame.
        name: "Zstd decompress: skippable frame",
        input: "502a4d18040000006d65746128b52ffd2403190000616263990977ad",
        expectedOutput: "abc",
        recipeConfig: [
            {
                op: "From Hex",
                args: ["None"]
            },
            {
                op: "Zstd Decompress",
                args: []
            }
        ]
    },
    {
        // Generated using: printf 'The cat sat on the mat.' | zstd -3 --check -c | xxd -p | tr -d '\n'
        name: "Zstd decompress: frame with content checksum",
        input: "28b52ffd0458b900005468652063617420736174206f6e20746865206d61742e2d278f35",
        expectedOutput: "The cat sat on the mat.",
        recipeConfig: [
            {
                op: "From Hex",
                args: ["None"]
            },
            {
                op: "Zstd Decompress",
                args: []
            }
        ]
    },
    {
        // The first 20 bytes of the streamed frame above.
        name: "Zstd decompress: truncated input error",
        input: "28b52ffd0458040100c054686520636174207361",
        expectedOutput: "Failed to decompress: the input ends part way through a Zstandard frame.",
        recipeConfig: [
            {
                op: "From Hex",
                args: ["None"]
            },
            {
                op: "Zstd Decompress",
                args: []
            }
        ]
    },
    {
        // Generated using: for i in $(seq 200); do echo "sample record number $i with some shared text" > s$i; done; zstd --train s* -o dict; printf 'sample record number 7 with some shared text' | zstd -D dict -c | xxd -p | tr -d '\n'
        name: "Zstd decompress: dictionary frame error",
        input: "28b52ffd075864e4f8244d000000023c9480b06a0608f04cfd05",
        expectedOutput: "Failed to decompress: the input was compressed with a dictionary, which is not supported.",
        recipeConfig: [
            {
                op: "From Hex",
                args: ["None"]
            },
            {
                op: "Zstd Decompress",
                args: []
            }
        ]
    },
    {
        name: "Zstd decompress: invalid input error",
        input: "00010203",
        expectedOutput: "Failed to decompress: the input is not valid Zstandard data.",
        recipeConfig: [
            {
                op: "From Hex",
                args: ["None"]
            },
            {
                op: "Zstd Decompress",
                args: []
            }
        ]
    },
    {
        // The checksummed frame above, with the last byte of its checksum changed.
        name: "Zstd decompress: checksum mismatch error",
        input: "28b52ffd0458b900005468652063617420736174206f6e20746865206d61742e2d278f36",
        expectedOutput: "Failed to decompress: the input is corrupt, as the decompressed data does not match its checksum.",
        recipeConfig: [
            {
                op: "From Hex",
                args: ["None"]
            },
            {
                op: "Zstd Decompress",
                args: []
            }
        ]
    },
    {
        // A frame holding 'abc' that declares a 256MiB window, as zstd --long=28 does.
        name: "Zstd decompress: window too large error",
        input: "28b52ffd0090190000616263",
        expectedOutput: "Failed to decompress: the input needs a window larger than 128MiB, which is not supported.",
        recipeConfig: [
            {
                op: "From Hex",
                args: ["None"]
            },
            {
                op: "Zstd Decompress",
                args: []
            }
        ]
    },
    {
        // A frame of 4097 RLE blocks of 128KiB, one block over the limit, itself compressed
        // so that it fits here.
        name: "Zstd decompress: output size limit error",
        input: "28b52ffd600a3fb500007028b52ffd003802001000030010000100f97fde2101",
        expectedOutput: "Failed to decompress: the input decompresses to more than 512MiB.",
        recipeConfig: [
            {
                op: "From Hex",
                args: ["None"]
            },
            {
                op: "Zstd Decompress",
                args: []
            },
            {
                op: "Zstd Decompress",
                args: []
            }
        ]
    },
    {
        name: "Detect File Type: Zstd frame",
        input: "28b52ffd2017b900005468652063617420736174206f6e20746865206d61742e",
        expectedOutput: "File type:   Zstandard (zstd)\nExtension:   zst\nMIME type:   application/zstd\n",
        recipeConfig: [
            {
                op: "From Hex",
                args: ["None"]
            },
            {
                op: "Detect File Type",
                args: [true, true, true, true, true, true, true]
            }
        ]
    },
    {
        name: "Detect File Type: Zstd skippable frame",
        input: "502a4d18040000006d65746128b52ffd2403190000616263990977ad",
        expectedOutput: "File type:   Zstandard skippable frame (zstd)\nExtension:   zst\nMIME type:   application/zstd\n",
        recipeConfig: [
            {
                op: "From Hex",
                args: ["None"]
            },
            {
                op: "Detect File Type",
                args: [true, true, true, true, true, true, true]
            }
        ]
    }
]);

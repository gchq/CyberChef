/**
 * @author n1474335 [n1474335@gmail.com]
 * @copyright Crown Copyright 2016
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import Utils from "../Utils.mjs";
import forge from "node-forge";
import OperationError from "../errors/OperationError.mjs";

/**
 * AES Decrypt operation
 */
class AESDecrypt extends Operation {

    /**
     * AESDecrypt constructor
     */
    constructor() {
        super();

        this.name = "AES Decrypt";
        this.module = "Ciphers";
        this.description = "Advanced Encryption Standard (AES) is a U.S. Federal Information Processing Standard (FIPS). It was selected after a 5-year process where 15 competing designs were evaluated.<br><br><b>Key:</b> The following algorithms will be used based on the size of the key:<ul><li>16 bytes = AES-128</li><li>24 bytes = AES-192</li><li>32 bytes = AES-256</li></ul><br><br><b>IV:</b> The Initialization Vector should be 16 bytes long. If not entered, it will default to 16 null bytes.<br><br><b>Padding:</b> In CBC and ECB mode, PKCS#7 padding will be used as a default.<br><br><b>GCM Tag:</b> This field is ignored unless 'GCM' mode is used. Truncated tags of 16, 15, 14, 13, 12, 8 or 4 bytes are accepted.";
        this.infoURL = "https://wikipedia.org/wiki/Advanced_Encryption_Standard";
        this.inputType = "string";
        this.outputType = "string";
        this.args = [
            {
                "name": "Key",
                "type": "toggleString",
                "value": "",
                "toggleValues": ["Hex", "UTF8", "Latin1", "Base64"]
            },
            {
                "name": "IV",
                "type": "toggleString",
                "value": "",
                "toggleValues": ["Hex", "UTF8", "Latin1", "Base64"]
            },
            {
                "name": "IV Length",
                "type": "number",
                "value": 16
            },
            {
                "name": "Mode",
                "type": "argSelector",
                "value": [
                    {
                        name: "CBC",
                        off: [6, 7]
                    },
                    {
                        name: "CFB",
                        off: [6, 7]
                    },
                    {
                        name: "OFB",
                        off: [6, 7]
                    },
                    {
                        name: "CTR",
                        off: [6, 7]
                    },
                    {
                        name: "GCM",
                        on: [6, 7]
                    },
                    {
                        name: "ECB",
                        off: [6, 7]
                    },
                    {
                        name: "CBC/NoPadding",
                        off: [6, 7]
                    },
                    {
                        name: "ECB/NoPadding",
                        off: [6, 7]
                    }
                ]
            },
            {
                "name": "Input",
                "type": "option",
                "value": ["Hex", "Raw"]
            },
            {
                "name": "Output",
                "type": "option",
                "value": ["Raw", "Hex"]
            },
            {
                "name": "GCM Tag",
                "type": "toggleString",
                "value": "",
                "toggleValues": ["Hex", "UTF8", "Latin1", "Base64"]
            },
            {
                "name": "Additional Authenticated Data",
                "type": "toggleString",
                "value": "",
                "toggleValues": ["Hex", "UTF8", "Latin1", "Base64"]
            },
            {
                "name": "IV from input",
                "type": "argSelector",
                "value": [
                    {
                        name: "Off",
                        on: [1],
                        off: [2]
                    },
                    {
                        name: "From start",
                        on: [2],
                        off: [1]
                    }, {
                        name: "From end",
                        on: [2],
                        off: [1]
                    }
                ]
            }
        ];
    }

    /**
     * @param {string} input
     * @param {Object[]} args
     * @returns {string}
     *
     * @throws {OperationError} if cannot decrypt input or invalid key length
     */
    run(input, args) {
        let iv;

        const key = Utils.convertToByteString(args[0].string, args[0].option),
            ivLength = args[2],
            mode = args[3].split("/")[0],
            noPadding = args[3].endsWith("NoPadding"),
            inputType = args[4],
            outputType = args[5],
            gcmTag = Utils.convertToByteString(args[6].string, args[6].option),
            aad = Utils.convertToByteString(args[7].string, args[7].option),
            ivFromInput = args[8];


        if ([16, 24, 32].indexOf(key.length) < 0) {
            throw new OperationError(`Invalid key length: ${key.length} bytes

The following algorithms will be used based on the size of the key:
  16 bytes = AES-128
  24 bytes = AES-192
  32 bytes = AES-256`);
        }

        input = Utils.convertToByteString(input, inputType);

        if (ivFromInput !== "Off") {
            if (input.length <= ivLength) {
                throw new OperationError(`Input is too short to contain an IV of ${ivLength} bytes.`);
            }

            if (ivFromInput === "From start") {
                iv = input.substr(0, ivLength);
                input = input.substr(ivLength);
            } else {
                iv = input.substr(input.length - ivLength);
                input = input.substr(0, input.length - ivLength);
            }
        } else {
            iv = Utils.convertToByteString(args[1].string, args[1].option);
        }

        const decipher = forge.cipher.createDecipher("AES-" + mode, key);

        /* Allow for a "no padding" mode */
        if (noPadding) {
            decipher.mode.unpad = function (output, options) {
                return true;
            };
        }

        // node-forge defaults the GCM tag to 16 bytes and rejects any other
        // length unless tagLength (in bits) is set. NIST SP 800-38D allows
        // 128, 120, 112, 104, 96, 64 and 32 bits. An empty tag keeps the
        // historical default rather than passing a length of 0.
        let gcmTagLength;
        if (mode === "GCM" && gcmTag.length > 0) {
            const supportedTagBytes = [16, 15, 14, 13, 12, 8, 4];
            if (supportedTagBytes.indexOf(gcmTag.length) < 0) {
                throw new OperationError(`Invalid GCM authentication tag length: ${gcmTag.length} bytes

Supported tag lengths are 16, 15, 14, 13, 12, 8 and 4 bytes.`);
            }
            gcmTagLength = gcmTag.length * 8;
        }

        decipher.start({
            iv: iv.length === 0 ? "" : iv,
            tag: mode === "GCM" ? gcmTag : undefined,
            tagLength: gcmTagLength,
            additionalData: mode === "GCM" ? aad : undefined
        });
        decipher.update(forge.util.createBuffer(input));
        const result = decipher.finish();

        if (result) {
            return outputType === "Hex" ? decipher.output.toHex() : decipher.output.getBytes();
        } else {
            throw new OperationError("Unable to decrypt input with these parameters.");
        }
    }

}

export default AESDecrypt;

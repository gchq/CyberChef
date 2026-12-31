/**
 * @author Leon Zandman [leon@wirwar.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import { FORMATS, fromBase10 } from "../lib/Base10.mjs";

/**
 * From Base10 operation
 */
class FromBase10 extends Operation {

    /**
     * FromBase10 constructor
     */
    constructor() {
        super();

        this.name = "From Base10";
        this.module = "Default";
        this.description = "Base10 encodes arbitrary byte data as decimal digits. This is useful wherever only digits are allowed, and in QR codes, which store digits more compactly than other text.<br><br>Formats:<ul><li><b>Single integer</b>: the digits are one little-endian integer with leading zeros. The number of digits gives the number of bytes.</li><li><b>FIDO</b>: every 17 digits become 7 bytes. This is the encoding of the <code>FIDO:/</code> QR codes that are scanned to sign in with a passkey on another device. The decoded data is CBOR.</li></ul>e.g. <code>06513249</code> becomes <code>abc</code>";
        this.infoURL = "https://huonw.github.io/blog/2024/03/qr-base10-base64/";
        this.inputType = "string";
        this.outputType = "ArrayBuffer";
        this.args = [
            {
                name: "Format",
                type: "option",
                value: FORMATS
            },
            {
                name: "Remove non-alphabet chars",
                type: "boolean",
                value: true
            }
        ];
    }

    /**
     * @param {string} input
     * @param {Object[]} args
     * @returns {ArrayBuffer}
     */
    run(input, args) {
        const [format, removeNonAlphChars] = args;

        if (removeNonAlphChars) {
            input = input.replace(/[^0-9]/g, "");
        }

        return fromBase10(input, format).buffer;
    }

}

export default FromBase10;

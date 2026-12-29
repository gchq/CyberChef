/**
 * @author Leon Zandman [leon@wirwar.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import { FORMATS, toBase10 } from "../lib/Base10.mjs";

/**
 * To Base10 operation
 */
class ToBase10 extends Operation {

    /**
     * ToBase10 constructor
     */
    constructor() {
        super();

        this.name = "To Base10";
        this.module = "Default";
        this.description = "Base10 encodes arbitrary byte data as decimal digits. This is useful wherever only digits are allowed, and in QR codes, which store digits more compactly than other text.<br><br>Formats:<ul><li><b>Single integer</b>: the data is read as one little-endian integer and written with leading zeros, so that the number of digits gives the number of bytes.</li><li><b>FIDO</b>: every 7 bytes become 17 digits. This is the encoding of the <code>FIDO:/</code> QR codes that are scanned to sign in with a passkey on another device.</li></ul>e.g. <code>abc</code> becomes <code>06513249</code>";
        this.infoURL = "https://huonw.github.io/blog/2024/03/qr-base10-base64/";
        this.inputType = "ArrayBuffer";
        this.outputType = "string";
        this.args = [
            {
                name: "Format",
                type: "option",
                value: FORMATS
            }
        ];
    }

    /**
     * @param {ArrayBuffer} input
     * @param {Object[]} args
     * @returns {string}
     */
    run(input, args) {
        const [format] = args;
        return toBase10(new Uint8Array(input), format);
    }

}

export default ToBase10;

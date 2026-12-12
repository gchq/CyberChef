/**
 * @author n1474335 [n1474335@gmail.com]
 * @copyright Crown Copyright 2016
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import Utils from "../Utils.mjs";
import {ALPHABET_OPTIONS} from "../lib/Base32.mjs";


/**
 * From Base32 operation
 */
class FromBase32 extends Operation {

    /**
     * FromBase32 constructor
     */
    constructor() {
        super();

        this.name = "From Base32";
        this.module = "Default";
        this.description = "Base32 is a notation for encoding arbitrary byte data using a restricted set of symbols that can be conveniently used by humans and processed by computers. It uses a smaller set of characters than Base64, usually the uppercase alphabet and the numbers 2 to 7.";
        this.infoURL = "https://wikipedia.org/wiki/Base32";
        this.inputType = "string";
        this.outputType = "byteArray";
        this.args = [
            {
                name: "Alphabet",
                type: "editableOption",
                value: ALPHABET_OPTIONS
            },
            {
                name: "Remove non-alphabet chars",
                type: "boolean",
                value: true
            }
        ];
        this.checks = [
            {
                pattern: "^(?:[A-Z2-7]{8})+(?:[A-Z2-7]{2}={6}|[A-Z2-7]{4}={4}|[A-Z2-7]{5}={3}|[A-Z2-7]{7}={1})?$",
                flags: "",
                args: ["A-Z2-7=", false]
            },
            {
                pattern: "^(?:[0-9A-V]{8})+(?:[0-9A-V]{2}={6}|[0-9A-V]{4}={4}|[0-9A-V]{5}={3}|[0-9A-V]{7}={1})?$",
                flags: "",
                args: ["0-9A-V=", false]
            }
        ];
    }

    /**
     * @param {string} input
     * @param {Object[]} args
     * @returns {byteArray}
     */
    run(input, args) {
        if (!input) return [];

        const alphabet = args[0] ?
                Utils.expandAlphRange(args[0]).join("") : "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567=",
            removeNonAlphChars = args[1],
            output = [];

        let i = 0;

        if (removeNonAlphChars) {
            const re = new RegExp("[^" + alphabet.replace(/[\]\\\-^]/g, "\\$&") + "]", "g");
            input = input.replace(re, "");
        }

        while (i < input.length) {
            // Characters are only valid data if they fall within the first
            // 32 entries of the alphabet. Missing characters, padding and
            // anything else are treated as absent so that the final quantum
            // is decoded according to how much of it is actually present.
            const enc = [];
            let present = 0;
            for (let j = 0; j < 8; j++) {
                const c = input.charAt(i++);
                const idx = c === "" ? -1 : alphabet.indexOf(c);
                const valid = idx >= 0 && idx < 32;
                enc.push(valid ? idx : 0);
                if (valid && present === j) present++;
            }

            const chr1 = (enc[0] << 3) | (enc[1] >> 2),
                chr2 = ((enc[1] & 3) << 6) | (enc[2] << 1) | (enc[3] >> 4),
                chr3 = ((enc[3] & 15) << 4) | (enc[4] >> 1),
                chr4 = ((enc[4] & 1) << 7) | (enc[5] << 2) | (enc[6] >> 3),
                chr5 = ((enc[6] & 7) << 5) | enc[7];

            if (present >= 2) output.push(chr1);
            if (present >= 4) output.push(chr2);
            if (present >= 5) output.push(chr3);
            if (present >= 7) output.push(chr4);
            if (present >= 8) output.push(chr5);
        }

        return output;
    }

}

export default FromBase32;


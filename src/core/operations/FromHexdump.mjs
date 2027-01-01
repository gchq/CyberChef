/**
 * @author n1474335 [n1474335@gmail.com]
 * @copyright Crown Copyright 2016
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import { fromHex } from "../lib/Hex.mjs";
import { isWorkerEnvironment } from "../Utils.mjs";


/**
 * Appends copies of a hexdump line for each line that a "*" marker stood for, up to the
 * offset of the next line.
 *
 * @param {byteArray} output
 * @param {Object} previous - The line before the marker
 * @param {number|null} previous.offset
 * @param {byteArray} previous.bytes
 * @param {number} nextOffset
 */
function repeatLine(output, previous, nextOffset) {
    const length = previous.bytes.length;
    if (previous.offset === null || length === 0) return;

    for (let pos = previous.offset + length; pos + length <= nextOffset; pos += length) {
        for (let i = 0; i < length; i++) {
            output.push(previous.bytes[i]);
        }
    }
}


/**
 * From Hexdump operation
 */
class FromHexdump extends Operation {

    /**
     * FromHexdump constructor
     */
    constructor() {
        super();

        this.name = "From Hexdump";
        this.module = "Default";
        this.description = "Attempts to convert a hexdump back into raw data. This operation supports many different hexdump variations, but probably not all. Make sure you verify that the data it gives you is correct before continuing analysis.";
        this.infoURL = "https://wikipedia.org/wiki/Hex_dump";
        this.inputType = "string";
        this.outputType = "byteArray";
        this.args = [];
        this.checks = [
            {
                // Each line starts with a hex pair, and there is a second one.
                pattern: "^(?=[ \\t]*[\\dA-F]{2}[^\\n]*[\\dA-F]{2}|[^\\n]*\\n[ \\t]*[\\dA-F]{2})(?:[ \\t]*[\\dA-F]{2}[^\\n]*(?:\\n|$))+$",
                flags: "i",
                args: []
            },
        ];
    }

    /**
     * @param {string} input
     * @param {Object[]} args
     * @returns {byteArray}
     */
    run(input, args) {
        const output = [],
            regex = /^\s*(?:([\dA-F]{4,16})h?:?)?[ \t]+((?:[\dA-F]{2} ){1,8}(?:[ \t]|[\dA-F]{2}-)(?:[\dA-F]{2} ){1,8}|(?:[\dA-F]{4} )+(?:[\dA-F]{2})?|(?:[\dA-F]{2} )*[\dA-F]{2})/igm,
            // hexdump -C and xxd -a replace repeated lines with a line holding only "*"
            repeatMarker = /^[ \t]*\*[ \t]*$/m;
        let block, line, previous = null;

        while ((block = regex.exec(input))) {
            line = fromHex(block[2].replace(/-/g, " "));
            const offset = block[1] === undefined ? null : parseInt(block[1], 16);
            if (previous !== null && offset !== null && repeatMarker.test(input.slice(previous.end, block.index))) {
                repeatLine(output, previous, offset);
            }
            for (let i = 0; i < line.length; i++) {
                output.push(line[i]);
            }
            previous = {offset: offset, bytes: line, end: regex.lastIndex};
        }

        // hexdump -C ends with a line holding only the total length, which ends a run of repeats
        if (previous !== null) {
            const closingOffset = /^[ \t]*\*[ \t]*\r?\n[ \t]*([\dA-F]{4,16})[ \t]*$/im.exec(input.slice(previous.end));
            if (closingOffset) repeatLine(output, previous, parseInt(closingOffset[1], 16));
        }
        // Is this a CyberChef hexdump or is it from a different tool?
        const width = input.indexOf("\n");
        const w = (width - 13) / 4;
        // w should be the specified width of the hexdump and therefore a round number
        if (Math.floor(w) !== w || input.indexOf("\r") !== -1 || output.indexOf(13) !== -1) {
            if (isWorkerEnvironment()) self.setOption("attemptHighlight", false);
        }
        return output;
    }

    /**
     * Highlight From Hexdump
     *
     * @param {Object[]} pos
     * @param {number} pos[].start
     * @param {number} pos[].end
     * @param {Object[]} args
     * @returns {Object[]} pos
     */
    highlight(pos, args) {
        const w = args[0] || 16;
        const width = 14 + (w*4);

        let line = Math.floor(pos[0].start / width);
        let offset = pos[0].start % width;

        if (offset < 10) { // In line number section
            pos[0].start = line*w;
        } else if (offset > 10+(w*3)) { // In ASCII section
            pos[0].start = (line+1)*w;
        } else { // In byte section
            pos[0].start = line*w + Math.floor((offset-10)/3);
        }

        line = Math.floor(pos[0].end / width);
        offset = pos[0].end % width;

        if (offset < 10) { // In line number section
            pos[0].end = line*w;
        } else if (offset > 10+(w*3)) { // In ASCII section
            pos[0].end = (line+1)*w;
        } else { // In byte section
            pos[0].end = line*w + Math.ceil((offset-10)/3);
        }

        return pos;
    }

    /**
     * Highlight From Hexdump in reverse
     *
     * @param {Object[]} pos
     * @param {number} pos[].start
     * @param {number} pos[].end
     * @param {Object[]} args
     * @returns {Object[]} pos
     */
    highlightReverse(pos, args) {
        // Calculate overall selection
        const w = args[0] || 16,
            width = 14 + (w*4);
        let line = Math.floor(pos[0].start / w),
            offset = pos[0].start % w,
            start = 0,
            end = 0;

        pos[0].start = line*width + 10 + offset*3;

        line = Math.floor(pos[0].end / w);
        offset = pos[0].end % w;
        if (offset === 0) {
            line--;
            offset = w;
        }
        pos[0].end = line*width + 10 + offset*3 - 1;

        // Set up multiple selections for bytes
        let startLineNum = Math.floor(pos[0].start / width);
        const endLineNum = Math.floor(pos[0].end / width);

        if (startLineNum === endLineNum) {
            pos.push(pos[0]);
        } else {
            start = pos[0].start;
            end = (startLineNum+1) * width - w - 5;
            pos.push({ start: start, end: end });
            while (end < pos[0].end) {
                startLineNum++;
                start = startLineNum * width + 10;
                end = (startLineNum+1) * width - w - 5;
                if (end > pos[0].end) end = pos[0].end;
                pos.push({ start: start, end: end });
            }
        }

        // Set up multiple selections for ASCII
        const len = pos.length;
        let lineNum = 0;
        start = 0;
        end = 0;
        for (let i = 1; i < len; i++) {
            lineNum = Math.floor(pos[i].start / width);
            start = (((pos[i].start - (lineNum * width)) - 10) / 3) + (width - w -2) + (lineNum * width);
            end = (((pos[i].end + 1 - (lineNum * width)) - 10) / 3) + (width - w -2) + (lineNum * width);
            pos.push({ start: start, end: end });
        }
        return pos;
    }

}

export default FromHexdump;

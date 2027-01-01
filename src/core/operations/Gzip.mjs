/**
 * @author n1474335 [n1474335@gmail.com]
 * @copyright Crown Copyright 2016
 * @license Apache-2.0
 */

import Operation from "../Operation.mjs";
import {COMPRESSION_TYPE, ZLIB_COMPRESSION_TYPE_LOOKUP, gzipEmpty} from "../lib/Zlib.mjs";
import gzip from "zlibjs/bin/gzip.min.js";

const Zlib = gzip.Zlib;

/**
 * Gzip operation
 */
class Gzip extends Operation {

    /**
     * Gzip constructor
     */
    constructor() {
        super();

        this.name = "Gzip";
        this.module = "Compression";
        this.description = "Compresses data using the deflate algorithm with gzip headers.";
        this.infoURL = "https://wikipedia.org/wiki/Gzip";
        this.inputType = "ArrayBuffer";
        this.outputType = "ArrayBuffer";
        this.args = [
            {
                name: "Compression type",
                type: "option",
                value: COMPRESSION_TYPE
            },
            {
                name: "Filename (optional)",
                type: "string",
                value: ""
            },
            {
                name: "Comment (optional)",
                type: "string",
                value: ""
            },
            {
                name: "Include file checksum",
                type: "boolean",
                value: false
            }
        ];
    }

    /**
     * @param {ArrayBuffer} input
     * @param {Object[]} args
     * @returns {ArrayBuffer}
     */
    run(input, args) {
        const filename = args[1],
            comment = args[2];

        // zlibjs crashes when compressing empty input, so the correct
        // constant stream is constructed directly instead.
        if (input.byteLength === 0) {
            return gzipEmpty(args[0], filename, comment, args[3]).buffer;
        }

        const options = {
            deflateOptions: {
                compressionType: ZLIB_COMPRESSION_TYPE_LOOKUP[args[0]]
            },
            flags: {
                fhcrc: args[3]
            }
        };

        if (filename.length) {
            options.flags.fname = true;
            options.filename = filename;
        }
        if (comment.length) {
            options.flags.comment = true;
            options.flags.fcomment = true;
            options.comment = comment;
        }
        const gzipObj = new Zlib.Gzip(new Uint8Array(input), options);
        const compressed = new Uint8Array(gzipObj.compress());
        return compressed.buffer;
    }

}

export default Gzip;

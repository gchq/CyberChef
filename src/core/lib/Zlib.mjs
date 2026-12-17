/**
 * Zlib exports.
 *
 * @author n1474335 [n1474335@gmail.com]
 * @copyright Crown Copyright 2016
 * @license Apache-2.0
 */

import zlibAndGzip from "zlibjs/bin/zlib_and_gzip.min.js";
import crc32min from "zlibjs/bin/crc32.min.js";

const Zlib = zlibAndGzip.Zlib;
const CRC32 = crc32min.Zlib.CRC32;

export const COMPRESSION_TYPE = ["Dynamic Huffman Coding", "Fixed Huffman Coding", "None (Store)"];
export const INFLATE_BUFFER_TYPE = ["Adaptive", "Block"];
export const ZLIB_COMPRESSION_TYPE_LOOKUP = {
    "Fixed Huffman Coding":   Zlib.Deflate.CompressionType.FIXED,
    "Dynamic Huffman Coding": Zlib.Deflate.CompressionType.DYNAMIC,
    "None (Store)":           Zlib.Deflate.CompressionType.NONE,
};

/**
 * Correct raw deflate streams for an empty input, per compression type.
 *
 * zlibjs produces corrupt output when compressing empty input: in Fixed
 * Huffman mode the final byte is truncated off (emitting only 0x03), and in
 * Store mode the entire uninitialized 32KB output buffer is written. Its Gzip
 * wrapper crashes outright on empty input in all modes. The deflate stream
 * for an empty input contains no input-dependent data, so the correct output
 * is a constant per compression type and can be emitted directly.
 *
 * The Dynamic Huffman value is the valid empty dynamic block that zlibjs
 * itself produces for empty input (verified to inflate correctly), kept for
 * consistency with its non-empty output.
 */
export const EMPTY_RAW_DEFLATE_LOOKUP = {
    "Fixed Huffman Coding":   [0x03, 0x00],
    "Dynamic Huffman Coding": [0x05, 0xc0, 0x81, 0x08, 0x00, 0x00, 0x00, 0x00, 0x20, 0x7f, 0xeb, 0x03],
    "None (Store)":           [0x01, 0x00, 0x00, 0xff, 0xff],
};

/**
 * Zlib header bytes emitted by zlibjs for each compression type, matching the
 * compression level flags it uses for non-empty inputs.
 */
export const ZLIB_HEADER_LOOKUP = {
    "Fixed Huffman Coding":   [0x78, 0x5e],
    "Dynamic Huffman Coding": [0x78, 0x9c],
    "None (Store)":           [0x78, 0x01],
};

/**
 * Produces the correct raw deflate stream for an empty input.
 *
 * @param {string} compressionType - One of the COMPRESSION_TYPE values
 * @returns {Uint8Array}
 */
export function deflateEmpty(compressionType) {
    return new Uint8Array(EMPTY_RAW_DEFLATE_LOOKUP[compressionType]);
}

/**
 * Produces the correct zlib-wrapped deflate stream for an empty input.
 * The adler32 checksum of empty input is 1.
 *
 * @param {string} compressionType - One of the COMPRESSION_TYPE values
 * @returns {Uint8Array}
 */
export function zlibDeflateEmpty(compressionType) {
    const stream = [
        ...ZLIB_HEADER_LOOKUP[compressionType],
        ...EMPTY_RAW_DEFLATE_LOOKUP[compressionType],
        0x00, 0x00, 0x00, 0x01
    ];
    return new Uint8Array(stream);
}

/**
 * Produces a correct gzip stream for an empty input, honouring the optional
 * filename, comment and header checksum flags in the same layout zlibjs uses
 * for non-empty inputs. The crc32 and input size of empty input are both 0.
 *
 * @param {string} compressionType - One of the COMPRESSION_TYPE values
 * @param {string} filename - Optional original filename
 * @param {string} comment - Optional comment
 * @param {boolean} fhcrc - Whether to include a header checksum
 * @returns {Uint8Array}
 */
export function gzipEmpty(compressionType, filename, comment, fhcrc) {
    const crc32 = CRC32.calc,
        hasFilename = typeof filename === "string" && filename.length > 0,
        hasComment = typeof comment === "string" && comment.length > 0;

    let flg = 0x00;
    if (fhcrc) flg |= 0x02;
    if (hasFilename) flg |= 0x08;
    if (hasComment) flg |= 0x10;

    const header = [0x1f, 0x8b, 0x08, flg];

    // MTIME, matching zlibjs behaviour of using the current time
    const mtime = Math.floor(Date.now() / 1000);
    for (let i = 0; i < 4; i++) {
        header.push((mtime >>> (8 * i)) & 0xff);
    }

    // XFL and OS bytes as emitted by zlibjs
    header.push(0x00, 0xff);

    if (hasFilename) {
        for (let i = 0; i < filename.length; i++) {
            header.push(filename.charCodeAt(i) & 0xff);
        }
        header.push(0x00);
    }

    if (hasComment) {
        for (let i = 0; i < comment.length; i++) {
            header.push(comment.charCodeAt(i) & 0xff);
        }
        header.push(0x00);
    }

    if (fhcrc) {
        // The header checksum is the two least significant bytes of the
        // crc32 of the header bytes so far, little-endian.
        const hcrc = crc32(new Uint8Array(header)) & 0xffff;
        header.push(hcrc & 0xff, (hcrc >>> 8) & 0xff);
    }

    return new Uint8Array([
        ...header,
        ...EMPTY_RAW_DEFLATE_LOOKUP[compressionType],
        0x00, 0x00, 0x00, 0x00, // crc32 of empty input
        0x00, 0x00, 0x00, 0x00  // input size of empty input
    ]);
}

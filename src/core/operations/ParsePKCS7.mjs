/**
 * @author Ajay Raghav
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import r from "jsrsasign";
import Operation from "../Operation.mjs";
import OperationError from "../errors/OperationError.mjs";
import Utils from "../Utils.mjs";
import { fromBase64 } from "../lib/Base64.mjs";
import { fromHex, toHex } from "../lib/Hex.mjs";
import { formatByteStr, formatDate, formatDnObj } from "../lib/PublicKey.mjs";
import ParseX509Certificate from "./ParseX509Certificate.mjs";

/**
 * Names for PKCS#7 / CMS content types and attributes that jsrsasign does not
 * know about, or for which a clearer CMS specific name exists.
 */
const OID_NAMES = {
    "1.2.840.113549.1.7.1": "data",
    "1.2.840.113549.1.7.2": "signedData",
    "1.2.840.113549.1.7.3": "envelopedData",
    "1.2.840.113549.1.7.4": "signedAndEnvelopedData",
    "1.2.840.113549.1.7.5": "digestedData",
    "1.2.840.113549.1.7.6": "encryptedData",
    "1.2.840.113549.1.9.15": "smimeCapabilities",
    "1.2.840.113549.1.9.16.1.2": "authenticatedData",
    "1.2.840.113549.1.9.16.1.4": "tSTInfo",
    "1.2.840.113549.1.9.16.1.9": "compressedData",
    "1.2.840.113549.1.9.16.1.23": "authEnvelopedData",
    "1.2.840.113549.1.9.16.2.11": "encrypKeyPref",
    "1.3.6.1.4.1.311.2.1.4": "SpcIndirectDataContent (Authenticode)",
    "1.3.6.1.4.1.311.2.1.11": "SpcStatementType",
    "1.3.6.1.4.1.311.2.1.12": "SpcSpOpusInfo",
    "1.3.6.1.4.1.311.2.4.1": "SpcNestedSignature",
    "1.3.6.1.4.1.311.3.3.1": "msCounterSignature (RFC 3161 timestamp)",
    "1.3.6.1.4.1.311.10.1": "certTrustList",
};

const MAX_DEPTH = 4;
const MAX_BER_DEPTH = 64;
const CONTENT_PREVIEW_BYTES = 64;

/**
 * Parse PKCS#7 / CMS operation
 */
class ParsePKCS7 extends Operation {

    /**
     * ParsePKCS7 constructor
     */
    constructor() {
        super();

        this.name = "Parse PKCS7 / CMS";
        this.module = "PublicKey";
        this.description = "Parses a PKCS#7 / Cryptographic Message Syntax (CMS) structure, such as an Authenticode signature, an S/MIME message or a .p7b certificate chain, and displays its contents in a human readable format.<br><br>For SignedData the digest algorithms, encapsulated content, embedded certificates and CRLs, and signer infos (including signed attributes such as signingTime and messageDigest) are shown. Countersignatures and RFC 3161 timestamp tokens in unsigned attributes are parsed as well. For EnvelopedData the recipient infos and content-encryption algorithm are shown. DigestedData, EncryptedData and Data are also supported.<br><br>Both DER and BER (e.g. indefinite-length, streamed S/MIME) encodings are accepted.<br><br>Tags: PKCS#7, P7B, P7S, P7M, CMS, S/MIME, Authenticode";
        this.infoURL = "https://wikipedia.org/wiki/PKCS_7";
        this.inputType = "string";
        this.outputType = "string";
        this.args = [
            {
                "name": "Input format",
                "type": "option",
                "value": ["PEM", "DER Hex", "Base64", "Raw"]
            }
        ];
        this.checks = [
            {
                "pattern": "^-+BEGIN (PKCS7|CMS)-+\\r?\\n[\\da-z+/=\\n\\r]+-+END (PKCS7|CMS)-+\\r?\\n?$",
                "flags": "i",
                "args": ["PEM"]
            }
        ];
    }

    /**
     * @param {string} input
     * @param {Object[]} args
     * @returns {string}
     */
    run(input, args) {
        if (!input.length) {
            return "No input";
        }

        const hex = berToDer(inputToHex(input, args[0]));

        try {
            return parseContentInfo(hex, 0, 0);
        } catch (err) {
            if (err instanceof OperationError) throw err;
            throw new OperationError(`Unable to parse PKCS#7 structure: ${err.message || err}`);
        }
    }

}


/**
 * Converts the input to a hex string according to the selected input format.
 *
 * @param {string} input
 * @param {string} inputFormat
 * @returns {string}
 */
function inputToHex(input, inputFormat) {
    switch (inputFormat) {
        case "PEM": {
            const pem = /-----BEGIN ([A-Z0-9 ]+)-----([\s\S]*?)-----END \1-----/.exec(input);
            if (!pem) {
                throw new OperationError("Invalid PEM input: no PEM block found");
            }
            if (pem[1] !== "PKCS7" && pem[1] !== "CMS") {
                throw new OperationError(`Invalid PEM input: expected a PKCS7 or CMS block, found ${pem[1]}`);
            }
            return base64ToHex(pem[2]);
        }
        case "DER Hex":
            return input.replace(/\s/g, "").toLowerCase();
        case "Base64":
            return base64ToHex(input);
        case "Raw":
            return toHex(Utils.strToArrayBuffer(input), "");
        default:
            throw new OperationError("Undefined input format");
    }
}

/**
 * Decodes Base64 to a hex string.
 *
 * @param {string} b64
 * @returns {string}
 */
function base64ToHex(b64) {
    try {
        return toHex(fromBase64(b64.replace(/\s/g, ""), null, "byteArray"), "");
    } catch (err) {
        throw new OperationError("Invalid Base64 input");
    }
}


/**
 * Re-encodes BER as DER so that it can be read by jsrsasign's ASN1HEX, which
 * only understands definite lengths. Indefinite and non-minimal lengths are
 * rewritten and constructed OCTET STRINGs are merged into primitive ones.
 * Trailing zero bytes (e.g. Authenticode padding) are ignored.
 *
 * @param {string} hex
 * @returns {string}
 */
function berToDer(hex) {
    if (!/^(?:[\da-f]{2})+$/.test(hex)) {
        throw invalidEncoding();
    }
    const bytes = fromHex(hex, "None");
    const tlv = readBerTlv(bytes, 0, 0);
    if (bytes.slice(tlv.end).some(b => b !== 0)) {
        throw invalidEncoding();
    }
    return encodeTlv(tlv);
}

/**
 * Reads a BER encoded TLV, returning its DER encoded value.
 *
 * @param {number[]} bytes
 * @param {number} pos
 * @param {number} depth
 * @returns {{tag: string, value: string, end: number}}
 */
function readBerTlv(bytes, pos, depth) {
    if (depth > MAX_BER_DEPTH || pos >= bytes.length) {
        throw invalidEncoding();
    }

    const start = pos;
    const constructed = (bytes[pos] & 0x20) !== 0;
    if ((bytes[pos++] & 0x1f) === 0x1f) { // High tag number form
        while (bytes[pos] & 0x80) pos++;
        pos++;
    }
    if (pos >= bytes.length) {
        throw invalidEncoding();
    }
    const tag = toHex(bytes.slice(start, pos), "");

    let end = null; // null means indefinite length
    const lenByte = bytes[pos++];
    if (lenByte === 0x80) {
        if (!constructed) throw invalidEncoding();
    } else {
        let len = lenByte;
        if (lenByte & 0x80) {
            const n = lenByte & 0x7f;
            if (n > 4 || pos + n > bytes.length) throw invalidEncoding();
            len = 0;
            for (let i = 0; i < n; i++) len = len * 256 + bytes[pos++];
        }
        end = pos + len;
        if (end > bytes.length) throw invalidEncoding();
    }

    if (!constructed) {
        return {tag, value: toHex(bytes.slice(pos, end), ""), end};
    }

    const children = [];
    while (end === null ? bytes[pos] !== 0 || bytes[pos + 1] !== 0 : pos < end) {
        const child = readBerTlv(bytes, pos, depth + 1);
        children.push(child);
        pos = child.end;
    }
    if (end === null) {
        end = pos + 2; // End-of-contents octets
    } else if (pos !== end) {
        throw invalidEncoding();
    }

    if (tag === "24") { // Constructed OCTET STRING
        if (children.some(c => c.tag !== "04")) throw invalidEncoding();
        return {tag: "04", value: children.map(c => c.value).join(""), end};
    }
    return {tag, value: children.map(encodeTlv).join(""), end};
}

/**
 * DER encodes a TLV.
 *
 * @param {{tag: string, value: string}} tlv
 * @returns {string}
 */
function encodeTlv(tlv) {
    const len = tlv.value.length / 2;
    let lenHex = len.toString(16);
    if (lenHex.length % 2) lenHex = "0" + lenHex;
    if (len > 127) {
        lenHex = (0x80 + lenHex.length / 2).toString(16) + lenHex;
    }
    return tlv.tag + lenHex + tlv.value;
}

/**
 * @returns {OperationError}
 */
function invalidEncoding() {
    return new OperationError("Invalid PKCS#7 input: not a valid BER or DER encoded ASN.1 structure");
}


/**
 * Parses a ContentInfo structure.
 *
 * ContentInfo ::= SEQUENCE {
 *   contentType ContentType,
 *   content [0] EXPLICIT ANY DEFINED BY contentType OPTIONAL }
 *
 * @param {string} hex
 * @param {number} idx
 * @param {number} depth
 * @returns {string}
 */
function parseContentInfo(hex, idx, depth) {
    const children = r.ASN1HEX.getChildIdx(hex, idx);
    if (hex.substr(idx, 2) !== "30" || children.length < 1 || hex.substr(children[0], 2) !== "06") {
        throw new OperationError("Invalid PKCS#7 input: expected a ContentInfo structure");
    }

    const oid = r.ASN1HEX.hextooidstr(r.ASN1HEX.getV(hex, children[0]));
    if (!/^1\.2\.840\.113549\.1\.(7\.[1-6]|9\.16\.1\.\d+)$/.test(oid)) {
        throw new OperationError(`Invalid PKCS#7 input: unknown content type ${oid}`);
    }

    let out = `Content Type:     ${oidToName(oid)}\n`;
    if (children.length < 2) {
        return out + "Content:          absent";
    }

    const contentIdx = getExplicitContent(hex, children[1]);
    switch (oid) {
        case "1.2.840.113549.1.7.1":
            return out + formatField("Content", formatContentPreview(hex, contentIdx), 0);
        case "1.2.840.113549.1.7.2":
            return out + parseSignedData(hex, contentIdx, depth);
        case "1.2.840.113549.1.7.3":
            return out + parseEnvelopedData(hex, contentIdx);
        case "1.2.840.113549.1.7.5":
            return out + parseDigestedData(hex, contentIdx);
        case "1.2.840.113549.1.7.6":
            return out + parseEncryptedData(hex, contentIdx);
        default:
            out += formatField("Content", formatContentPreview(hex, contentIdx), 0);
            return out + "\n(Detailed parsing of this content type is not supported)";
    }
}

/**
 * Returns the index of the value inside a [0] EXPLICIT wrapper.
 *
 * @param {string} hex
 * @param {number} idx
 * @returns {number}
 */
function getExplicitContent(hex, idx) {
    const children = r.ASN1HEX.getChildIdx(hex, idx);
    if (hex.substr(idx, 2) !== "a0" || children.length !== 1) {
        throw new OperationError("Invalid PKCS#7 input: expected [0] EXPLICIT content");
    }
    return children[0];
}

/**
 * Parses SignedData.
 *
 * SignedData ::= SEQUENCE {
 *   version CMSVersion,
 *   digestAlgorithms DigestAlgorithmIdentifiers,
 *   encapContentInfo EncapsulatedContentInfo,
 *   certificates [0] IMPLICIT CertificateSet OPTIONAL,
 *   crls [1] IMPLICIT RevocationInfoChoices OPTIONAL,
 *   signerInfos SignerInfos }
 *
 * @param {string} hex
 * @param {number} idx
 * @param {number} depth
 * @returns {string}
 */
function parseSignedData(hex, idx, depth) {
    const children = r.ASN1HEX.getChildIdx(hex, idx);
    let i = 0;

    let out = formatField("Version", parseInteger(hex, children[i++]), 0);

    const digestAlgs = r.ASN1HEX.getChildIdx(hex, children[i++]);
    out += `Digest Algorithms (${digestAlgs.length})\n`;
    digestAlgs.forEach(algIdx => {
        out += `  ${parseAlgorithmName(hex, algIdx)}\n`;
    });

    out += "Encapsulated Content\n";
    out += indent(parseEncapContentInfo(hex, children[i++]), 2) + "\n";

    let certs = [], crls = [];
    if (hex.substr(children[i], 2) === "a0") {
        certs = r.ASN1HEX.getChildIdx(hex, children[i++]);
    }
    if (hex.substr(children[i], 2) === "a1") {
        crls = r.ASN1HEX.getChildIdx(hex, children[i++]);
    }

    out += `Certificates (${certs.length})\n`;
    const x509Parser = new ParseX509Certificate();
    certs.forEach((certIdx, n) => {
        out += `  Certificate ${n + 1}:\n`;
        if (hex.substr(certIdx, 2) !== "30") {
            out += "    Unsupported certificate format (not an X.509 certificate)\n";
            return;
        }
        let certStr;
        try {
            certStr = x509Parser.run(r.ASN1HEX.getTLV(hex, certIdx), ["DER Hex"]);
        } catch (err) {
            certStr = "Unable to parse certificate";
        }
        out += indent(certStr.trimEnd(), 4) + "\n";
    });

    out += `CRLs (${crls.length})\n`;
    crls.forEach((crlIdx, n) => {
        out += `  CRL ${n + 1}:\n`;
        try {
            const crl = new r.X509CRL(r.ASN1HEX.getTLV(hex, crlIdx));
            out += "    Issuer\n" + formatDnObj(crl.getIssuer(), 6) + "\n";
            out += formatField("This Update", formatTime(crl.getThisUpdate()), 4);
            const revoked = crl.getRevCertArray();
            out += formatField("Revoked", String(revoked ? revoked.length : 0), 4);
        } catch (err) {
            out += "    Unable to parse CRL\n";
        }
    });

    const signerInfos = children[i] === undefined ? [] : r.ASN1HEX.getChildIdx(hex, children[i]);
    out += `Signer Infos (${signerInfos.length})`;
    signerInfos.forEach((siIdx, n) => {
        out += `\n  Signer ${n + 1}:\n`;
        out += indent(parseSignerInfo(hex, siIdx, depth), 4);
    });

    return out;
}

/**
 * Parses EncapsulatedContentInfo.
 *
 * EncapsulatedContentInfo ::= SEQUENCE {
 *   eContentType ContentType,
 *   eContent [0] EXPLICIT OCTET STRING OPTIONAL }
 *
 * @param {string} hex
 * @param {number} idx
 * @returns {string}
 */
function parseEncapContentInfo(hex, idx) {
    const children = r.ASN1HEX.getChildIdx(hex, idx);
    const out = formatField("Content Type", parseOid(hex, children[0]), 0);

    if (children.length < 2) {
        return out + "Content:          absent";
    }
    const contentIdx = getExplicitContent(hex, children[1]);
    const type = r.ASN1HEX.hextooidstr(r.ASN1HEX.getV(hex, children[0]));
    if (type === "1.2.840.113549.1.9.16.1.4" && hex.substr(contentIdx, 2) === "04") {
        return out + "Content\n" + indent(parseTSTInfo(r.ASN1HEX.getV(hex, contentIdx)), 2);
    }
    return out + formatField("Content", formatContentPreview(hex, contentIdx), 0).trimEnd();
}

/**
 * Parses an RFC 3161 TSTInfo structure.
 *
 * TSTInfo ::= SEQUENCE {
 *   version INTEGER,
 *   policy TSAPolicyId,
 *   messageImprint MessageImprint,
 *   serialNumber INTEGER,
 *   genTime GeneralizedTime,
 *   ... }
 *
 * @param {string} hex - The DER encoded TSTInfo
 * @returns {string}
 */
function parseTSTInfo(hex) {
    const children = r.ASN1HEX.getChildIdx(hex, 0);
    if (hex.substr(0, 2) !== "30" || children.length < 5) {
        throw new OperationError("Invalid PKCS#7 input: invalid TSTInfo structure");
    }
    const [algIdx, digestIdx] = r.ASN1HEX.getChildIdx(hex, children[2]);
    let out = formatField("Version", parseInteger(hex, children[0]), 0);
    out += formatField("Policy", parseOid(hex, children[1]), 0);
    out += formatField("Hash Algorithm", parseAlgorithmName(hex, algIdx), 0);
    out += formatField("Message Imprint", formatByteStr(r.ASN1HEX.getV(hex, digestIdx), 16, 18), 0);
    out += formatField("Serial number", parseInteger(hex, children[3]), 0);
    out += formatField("Time", formatValue(hex, children[4]), 0);
    return out.trimEnd();
}

/**
 * Parses a SignerInfo.
 *
 * SignerInfo ::= SEQUENCE {
 *   version CMSVersion,
 *   sid SignerIdentifier,
 *   digestAlgorithm DigestAlgorithmIdentifier,
 *   signedAttrs [0] IMPLICIT SignedAttributes OPTIONAL,
 *   signatureAlgorithm SignatureAlgorithmIdentifier,
 *   signature SignatureValue,
 *   unsignedAttrs [1] IMPLICIT UnsignedAttributes OPTIONAL }
 *
 * @param {string} hex
 * @param {number} idx
 * @param {number} depth
 * @returns {string}
 */
function parseSignerInfo(hex, idx, depth) {
    const children = r.ASN1HEX.getChildIdx(hex, idx);
    let i = 0;

    let out = formatField("Version", parseInteger(hex, children[i++]), 0);
    out += parseIdentifier(hex, children[i++]);
    out += formatField("Digest Algorithm", parseAlgorithmName(hex, children[i++]), 0);

    if (hex.substr(children[i], 2) === "a0") {
        out += "Signed Attributes\n" + indent(parseAttributes(hex, children[i++], depth), 2) + "\n";
    }

    out += formatField("Signature Algorithm", parseAlgorithmName(hex, children[i++]), 0);
    out += formatField("Signature", formatByteStr(r.ASN1HEX.getV(hex, children[i++]), 16, 18), 0);

    if (hex.substr(children[i], 2) === "a1") {
        out += "Unsigned Attributes\n" + indent(parseAttributes(hex, children[i++], depth), 2) + "\n";
    }

    return out.trimEnd();
}

/**
 * Parses an IssuerAndSerialNumber or [0] SubjectKeyIdentifier.
 *
 * @param {string} hex
 * @param {number} idx
 * @returns {string}
 */
function parseIdentifier(hex, idx) {
    if (hex.substr(idx, 2) === "30") {
        const [issuerIdx, serialIdx] = r.ASN1HEX.getChildIdx(hex, idx);
        const issuer = new r.X509().getX500Name(r.ASN1HEX.getTLV(hex, issuerIdx));
        const sn = r.ASN1HEX.getV(hex, serialIdx);
        return "Issuer\n" + formatDnObj(issuer, 2) + "\n" +
            formatField("Serial number", `${new r.BigInteger(sn, 16).toString()} (0x${sn})`, 0);
    }
    return formatField("Subject Key ID", formatByteStr(r.ASN1HEX.getV(hex, idx), 16, 18), 0);
}

/**
 * Parses a SET OF Attribute.
 *
 * Attribute ::= SEQUENCE {
 *   attrType OBJECT IDENTIFIER,
 *   attrValues SET OF AttributeValue }
 *
 * @param {string} hex
 * @param {number} idx
 * @param {number} depth
 * @returns {string}
 */
function parseAttributes(hex, idx, depth) {
    let out = "";

    r.ASN1HEX.getChildIdx(hex, idx).forEach(attrIdx => {
        const [typeIdx, valuesIdx] = r.ASN1HEX.getChildIdx(hex, attrIdx);
        const oid = r.ASN1HEX.hextooidstr(r.ASN1HEX.getV(hex, typeIdx));
        const values = r.ASN1HEX.getChildIdx(hex, valuesIdx);

        out += `${oidToName(oid)}:\n`;
        values.forEach(valueIdx => {
            out += indent(formatAttributeValue(hex, valueIdx, oid, depth), 2) + "\n";
        });
    });

    return out.trimEnd();
}

/**
 * Formats an attribute value according to its type.
 *
 * @param {string} hex
 * @param {number} idx
 * @param {string} oid - The attribute type
 * @param {number} depth
 * @returns {string}
 */
function formatAttributeValue(hex, idx, oid, depth) {
    switch (oid) {
        case "1.2.840.113549.1.9.6": // counterSignature
            if (depth >= MAX_DEPTH) return "Nesting too deep";
            return parseSignerInfo(hex, idx, depth + 1);
        case "1.2.840.113549.1.9.16.2.14": // timeStampToken
        case "1.3.6.1.4.1.311.3.3.1": // msCounterSignature
        case "1.3.6.1.4.1.311.2.4.1": // SpcNestedSignature
            if (depth >= MAX_DEPTH) return "Nesting too deep";
            return parseContentInfo(hex, idx, depth + 1);
        case "1.2.840.113549.1.9.15": // smimeCapabilities
            return r.ASN1HEX.getChildIdx(hex, idx).map(capIdx => parseAlgorithmName(hex, capIdx)).join("\n");
    }

    return formatValue(hex, idx);
}

/**
 * Formats a generic ASN.1 value.
 *
 * @param {string} hex
 * @param {number} idx
 * @returns {string}
 */
function formatValue(hex, idx) {
    const tag = hex.substr(idx, 2);
    const v = r.ASN1HEX.getV(hex, idx);

    switch (tag) {
        case "02":
            return parseInteger(hex, idx);
        case "06":
            return parseOid(hex, idx);
        case "17":
        case "18":
            return formatTime(r.hextoutf8(v));
        case "0c": // UTF8String
        case "13": // PrintableString
        case "16": // IA5String
        case "1a": // VisibleString
            return r.hextoutf8(v);
        case "1e": // BMPString
            return String.fromCharCode(...(v.match(/.{4}/g) || []).map(c => parseInt(c, 16)));
        case "04":
        case "03":
            return formatByteStr(v || "00", 16, 0);
        default:
            return formatByteStr(r.ASN1HEX.getTLV(hex, idx), 16, 0);
    }
}

/**
 * Parses EnvelopedData.
 *
 * EnvelopedData ::= SEQUENCE {
 *   version CMSVersion,
 *   originatorInfo [0] IMPLICIT OriginatorInfo OPTIONAL,
 *   recipientInfos RecipientInfos,
 *   encryptedContentInfo EncryptedContentInfo,
 *   unprotectedAttrs [1] IMPLICIT UnprotectedAttributes OPTIONAL }
 *
 * @param {string} hex
 * @param {number} idx
 * @returns {string}
 */
function parseEnvelopedData(hex, idx) {
    const children = r.ASN1HEX.getChildIdx(hex, idx);
    let i = 0;

    let out = formatField("Version", parseInteger(hex, children[i++]), 0);
    if (hex.substr(children[i], 2) === "a0") {
        out += "Originator Info:  present\n";
        i++;
    }

    const recipients = r.ASN1HEX.getChildIdx(hex, children[i++]);
    out += `Recipient Infos (${recipients.length})\n`;
    recipients.forEach((riIdx, n) => {
        out += `  Recipient ${n + 1}:\n`;
        out += indent(parseRecipientInfo(hex, riIdx), 4) + "\n";
    });

    out += "Encrypted Content\n" + indent(parseEncryptedContentInfo(hex, children[i++]), 2);

    if (hex.substr(children[i], 2) === "a1") {
        out += "\nUnprotected Attributes\n" + indent(parseAttributes(hex, children[i], 0), 2);
    }
    return out;
}

/**
 * Parses a RecipientInfo.
 *
 * RecipientInfo ::= CHOICE {
 *   ktri KeyTransRecipientInfo,
 *   kari [1] KeyAgreeRecipientInfo,
 *   kekri [2] KEKRecipientInfo,
 *   pwri [3] PasswordRecipientInfo,
 *   ori [4] OtherRecipientInfo }
 *
 * @param {string} hex
 * @param {number} idx
 * @returns {string}
 */
function parseRecipientInfo(hex, idx) {
    const tag = hex.substr(idx, 2);
    const children = r.ASN1HEX.getChildIdx(hex, idx);
    let out;

    switch (tag) {
        case "30":
            // KeyTransRecipientInfo ::= SEQUENCE { version, rid, keyEncryptionAlgorithm, encryptedKey }
            out = "Type:             KeyTransRecipientInfo\n";
            out += formatField("Version", parseInteger(hex, children[0]), 0);
            out += parseIdentifier(hex, children[1]);
            out += formatField("Key Encryption", parseAlgorithmName(hex, children[2]), 0);
            out += formatField("Encrypted Key", formatByteStr(r.ASN1HEX.getV(hex, children[3]), 16, 18), 0);
            break;
        case "a1": {
            // KeyAgreeRecipientInfo ::= SEQUENCE { version, originator [0], ukm [1] OPTIONAL,
            //   keyEncryptionAlgorithm, recipientEncryptedKeys }
            out = "Type:             KeyAgreeRecipientInfo\n";
            out += formatField("Version", parseInteger(hex, children[0]), 0);
            const algIdx = children[hex.substr(children[2], 2) === "a1" ? 3 : 2];
            out += formatKeyEncryptionAlgorithm(hex, algIdx);
            const keys = r.ASN1HEX.getChildIdx(hex, children[children.indexOf(algIdx) + 1]);
            out += `Recipient Encrypted Keys (${keys.length})\n`;
            keys.forEach(keyIdx => {
                // RecipientEncryptedKey ::= SEQUENCE { rid, encryptedKey }
                const [ridIdx, encKeyIdx] = r.ASN1HEX.getChildIdx(hex, keyIdx);
                // rid is IssuerAndSerialNumber or rKeyId [0] IMPLICIT RecipientKeyIdentifier
                const id = hex.substr(ridIdx, 2) === "30" ? ridIdx : r.ASN1HEX.getChildIdx(hex, ridIdx)[0];
                out += indent(parseIdentifier(hex, id), 2);
                out += formatField("Encrypted Key", formatByteStr(r.ASN1HEX.getV(hex, encKeyIdx), 16, 18), 2);
            });
            break;
        }
        case "a2": {
            // KEKRecipientInfo ::= SEQUENCE { version, kekid, keyEncryptionAlgorithm, encryptedKey }
            out = "Type:             KEKRecipientInfo\n";
            out += formatField("Version", parseInteger(hex, children[0]), 0);
            const kekIdIdx = r.ASN1HEX.getChildIdx(hex, children[1])[0];
            out += formatField("KEK ID", formatByteStr(r.ASN1HEX.getV(hex, kekIdIdx), 16, 18), 0);
            out += formatKeyEncryptionAlgorithm(hex, children[2]);
            out += formatField("Encrypted Key", formatByteStr(r.ASN1HEX.getV(hex, children[3]), 16, 18), 0);
            break;
        }
        case "a3": {
            // PasswordRecipientInfo ::= SEQUENCE { version, keyDerivationAlgorithm [0] OPTIONAL,
            //   keyEncryptionAlgorithm, encryptedKey }
            out = "Type:             PasswordRecipientInfo\n";
            out += formatField("Version", parseInteger(hex, children[0]), 0);
            let i = 1;
            if (hex.substr(children[i], 2) === "a0") {
                out += formatField("Key Derivation", parseAlgorithmName(hex, children[i++]), 0);
            }
            out += formatKeyEncryptionAlgorithm(hex, children[i++]);
            out += formatField("Encrypted Key", formatByteStr(r.ASN1HEX.getV(hex, children[i]), 16, 18), 0);
            break;
        }
        case "a4":
            out = "Type:             OtherRecipientInfo\n";
            out += formatField("Type ID", parseOid(hex, children[0]), 0);
            break;
        default:
            out = formatField("Type", `Unknown (tag 0x${tag})`, 0);
    }
    return out.trimEnd();
}

/**
 * Formats a key encryption AlgorithmIdentifier, including the key wrap
 * algorithm if one is given in its parameters (as for key agreement and
 * password recipients).
 *
 * @param {string} hex
 * @param {number} idx
 * @returns {string}
 */
function formatKeyEncryptionAlgorithm(hex, idx) {
    const [oidIdx, paramsIdx] = r.ASN1HEX.getChildIdx(hex, idx);
    let out = formatField("Key Encryption", parseOid(hex, oidIdx), 0);
    if (paramsIdx !== undefined && hex.substr(paramsIdx, 2) === "30" &&
        hex.substr(r.ASN1HEX.getChildIdx(hex, paramsIdx)[0], 2) === "06") {
        out += formatField("Key Wrap", parseAlgorithmName(hex, paramsIdx), 0);
    }
    return out;
}

/**
 * Parses EncryptedContentInfo.
 *
 * EncryptedContentInfo ::= SEQUENCE {
 *   contentType ContentType,
 *   contentEncryptionAlgorithm ContentEncryptionAlgorithmIdentifier,
 *   encryptedContent [0] IMPLICIT EncryptedContent OPTIONAL }
 *
 * @param {string} hex
 * @param {number} idx
 * @returns {string}
 */
function parseEncryptedContentInfo(hex, idx) {
    const children = r.ASN1HEX.getChildIdx(hex, idx);
    let out = formatField("Content Type", parseOid(hex, children[0]), 0);

    const [algOidIdx, paramsIdx] = r.ASN1HEX.getChildIdx(hex, children[1]);
    out += formatField("Algorithm", parseOid(hex, algOidIdx), 0);
    if (paramsIdx !== undefined) {
        if (hex.substr(paramsIdx, 2) === "04") {
            out += formatField("IV", formatByteStr(r.ASN1HEX.getV(hex, paramsIdx), 16, 18), 0);
        } else if (hex.substr(paramsIdx, 2) !== "05") {
            out += formatField("Parameters", formatByteStr(r.ASN1HEX.getTLV(hex, paramsIdx), 16, 18), 0);
        }
    }

    if (children.length > 2) {
        // The IMPLICIT OCTET STRING is constructed (a0) in BER streamed output
        const parts = hex.substr(children[2], 2) === "a0" ? r.ASN1HEX.getChildIdx(hex, children[2]) : [children[2]];
        const length = parts.reduce((sum, p) => sum + r.ASN1HEX.getV(hex, p).length / 2, 0);
        out += formatField("Encrypted Data", `${length} bytes`, 0);
    } else {
        out += "Encrypted Data:   absent (detached)\n";
    }
    return out.trimEnd();
}

/**
 * Parses DigestedData.
 *
 * DigestedData ::= SEQUENCE {
 *   version CMSVersion,
 *   digestAlgorithm DigestAlgorithmIdentifier,
 *   encapContentInfo EncapsulatedContentInfo,
 *   digest Digest }
 *
 * @param {string} hex
 * @param {number} idx
 * @returns {string}
 */
function parseDigestedData(hex, idx) {
    const children = r.ASN1HEX.getChildIdx(hex, idx);
    let out = formatField("Version", parseInteger(hex, children[0]), 0);
    out += formatField("Digest Algorithm", parseAlgorithmName(hex, children[1]), 0);
    out += "Encapsulated Content\n" + indent(parseEncapContentInfo(hex, children[2]), 2) + "\n";
    out += formatField("Digest", formatByteStr(r.ASN1HEX.getV(hex, children[3]), 16, 18), 0);
    return out.trimEnd();
}

/**
 * Parses EncryptedData.
 *
 * EncryptedData ::= SEQUENCE {
 *   version CMSVersion,
 *   encryptedContentInfo EncryptedContentInfo,
 *   unprotectedAttrs [1] IMPLICIT UnprotectedAttributes OPTIONAL }
 *
 * @param {string} hex
 * @param {number} idx
 * @returns {string}
 */
function parseEncryptedData(hex, idx) {
    const children = r.ASN1HEX.getChildIdx(hex, idx);
    let out = formatField("Version", parseInteger(hex, children[0]), 0);
    out += "Encrypted Content\n" + indent(parseEncryptedContentInfo(hex, children[1]), 2);
    if (hex.substr(children[2], 2) === "a1") {
        out += "\nUnprotected Attributes\n" + indent(parseAttributes(hex, children[2], 0), 2);
    }
    return out;
}


/**
 * Returns a human readable name for an OID, followed by the OID itself.
 *
 * @param {string} oid
 * @returns {string}
 */
function oidToName(oid) {
    const name = Object.prototype.hasOwnProperty.call(OID_NAMES, oid) ?
        OID_NAMES[oid] : r.KJUR.asn1.x509.OID.oid2name(oid);
    return name ? `${name} (${oid})` : oid;
}

/**
 * Parses an OBJECT IDENTIFIER at the given index.
 *
 * @param {string} hex
 * @param {number} idx
 * @returns {string}
 */
function parseOid(hex, idx) {
    if (hex.substr(idx, 2) !== "06") {
        throw new OperationError("Invalid PKCS#7 input: expected an OBJECT IDENTIFIER");
    }
    return oidToName(r.ASN1HEX.hextooidstr(r.ASN1HEX.getV(hex, idx)));
}

/**
 * Parses the algorithm of an AlgorithmIdentifier SEQUENCE at the given index.
 *
 * @param {string} hex
 * @param {number} idx
 * @returns {string}
 */
function parseAlgorithmName(hex, idx) {
    return parseOid(hex, r.ASN1HEX.getChildIdx(hex, idx)[0]);
}

/**
 * Parses an INTEGER at the given index.
 *
 * @param {string} hex
 * @param {number} idx
 * @returns {string}
 */
function parseInteger(hex, idx) {
    if (hex.substr(idx, 2) !== "02") {
        throw new OperationError("Invalid PKCS#7 input: expected an INTEGER");
    }
    return new r.BigInteger(r.ASN1HEX.getV(hex, idx), 16).toString();
}

/**
 * Describes encapsulated content, giving its length and a hex preview.
 *
 * @param {string} hex
 * @param {number} idx
 * @returns {string}
 */
function formatContentPreview(hex, idx) {
    // Data is wrapped in an OCTET STRING, other content types are included directly
    const content = hex.substr(idx, 2) === "04" ? r.ASN1HEX.getV(hex, idx) : r.ASN1HEX.getTLV(hex, idx);
    const length = content.length / 2;
    let out = `${length} bytes`;
    if (length) {
        out += "\n" + formatByteStr(content.slice(0, CONTENT_PREVIEW_BYTES * 2), 16, 0);
        if (length > CONTENT_PREVIEW_BYTES) out += "...";
    }
    return out;
}

/**
 * Formats a UTCTime or GeneralizedTime string in the same way as Parse X.509 certificate.
 *
 * @param {string} time
 * @returns {string}
 */
function formatTime(time) {
    return `${formatDate(time)} (dd-mm-yyyy hh:mm:ss) (${time})`;
}

/**
 * Formats a key/value field, aligning the value at column 18.
 *
 * @param {string} key
 * @param {string} value
 * @param {number} spaces
 * @returns {string}
 */
function formatField(key, value, spaces) {
    const label = `${key}:`.padEnd(17, " ");
    const lines = value.split("\n");
    const pad = " ".repeat(18);
    return " ".repeat(spaces) + `${label} ${lines[0]}\n` +
        lines.slice(1).map(l => " ".repeat(spaces) + pad + l.trimStart() + "\n").join("");
}

/**
 * Indents every line of a multi-line string.
 *
 * @param {string} str
 * @param {number} spaces
 * @returns {string}
 */
function indent(str, spaces) {
    const pad = " ".repeat(spaces);
    return str.replace(/^(?=.)/gm, pad);
}

export default ParsePKCS7;

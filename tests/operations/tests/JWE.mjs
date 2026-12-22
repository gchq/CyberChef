/**
 * JWE tests.
 *
 * @license Apache-2.0
 */
import TestRegister from "../../lib/TestRegister.mjs";

const DIRECT_KEY = "0123456789abcdef0123456789abcdef";
const KNOWN_TOKEN = "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIn0..13iM-3PRp5GieOIU.2isx-qA.MVByauzx73qdyrb2s86NLg";

const PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEArnN8Ss97o1H1pX4fiG3j
AlziCMVfvECViZzVO8jfozy4Qb1v3bWFuWZDUYFTHvpLJnOsStCbJgEPIsoCeixv
HZXf0coWAJT4+KztCI1/iWiRGqe3TV4Nz7/g5yni/aBigw7AAoBxvyBaFxkp2Tp0
0dWJfvbwYhVfag6Atqwty7M51pfMRoO+GZMimRT7IYJ/VSv7REJHHsSjTYIJts3c
J+5F6Tyw5jQqgKX3gEPBYlHzBsjxplvYep8WhV9gGnoo4sYYAMqRNb0l2DOeE+OP
RKwZqnbALaHoiJiPO8+8DX8h2wLGeSNoOf2C23HRpJ0KPd5Hi4IqW1kNoYui4Htd
iwIDAQAB
-----END PUBLIC KEY-----`;

const PRIVATE_KEY = `-----BEGIN PRIVATE KEY-----
MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQCuc3xKz3ujUfWl
fh+IbeMCXOIIxV+8QJWJnNU7yN+jPLhBvW/dtYW5ZkNRgVMe+ksmc6xK0JsmAQ8i
ygJ6LG8dld/RyhYAlPj4rO0IjX+JaJEap7dNXg3Pv+DnKeL9oGKDDsACgHG/IFoX
GSnZOnTR1Yl+9vBiFV9qDoC2rC3LsznWl8xGg74ZkyKZFPshgn9VK/tEQkcexKNN
ggm2zdwn7kXpPLDmNCqApfeAQ8FiUfMGyPGmW9h6nxaFX2AaeijixhgAypE1vSXY
M54T449ErBmqdsAtoeiImI87z7wNfyHbAsZ5I2g5/YLbcdGknQo93keLgipbWQ2h
i6Lge12LAgMBAAECggEAEvxdmBS5q34lgmPWEbaH4L90GClG8ImE3Mu1R0Lm1/Cp
SvpPfO0fBxzykaHGBpaN7DrlkuTeJcYyvAIJP/urAijICaB5QYn1CLdlOquPqEg5
lpGPOPvV+/ixhOcBncHBRuspiXwqJPdj5qSl8c7TXOzlAGzmn34c+sFmT7swZr1G
ORr2M4bWnKNt5Xnow7v/g+oPXV+7o/1BiK3xkUXlUZMnx0iLhBFCTwa/vVre2slE
RVyfhM7D/pctFj5uczS0qglbufD+YyXWG4D56xRkz+B6j+S7MiScVDBOKxP1OcZ7
9zI10PVmO/voJDHjQjMr5zCEb29eGeHHpn5z5+nNcQKBgQDYAJ0o0N07qOAVA08U
Ljaee3enRnlgqHdwgDNIt2kI9BxOw9XZgGPNXSRvzDpF/8CynUwy3t1iKcKmegir
ep2YuYznKiPrqcNXwKj4jGwWJ0eXtLMHRtHOTMlviEMV4i4DlJGsDoQyyEgJ72KV
E9stai+OH5ic4IJ/YVkTz7+vsQKBgQDOwSxIvis7u9aDXkFKVI3tvSGy9szdpIQq
kSvbo8NFiZ78bKddUyh7tV6CArn0pAMd+BJ9uji/vPrQXQvYgvZ/8nOKs47//VnK
BiGFh4b7e6J6OtigTVhwfUoPKMlHHmNg8CtBv4RM/ljG0neqiRjKGKJNGd7EC3OQ
csQD07WL+wKBgHO6eHmK1k2FoHGBsVfFntvwmN4VoyiHel7bQR7frbXvXE9TG3uK
D27TTZdcm4gvi+Xm4xGKWKCkcTbSwVxmuJNALt8Xs+Eqto+ImL96NNr1tqTwWs82
QWi/uVk5b4AFC9Q9QIMnz+qJZhd0m6P13IOLlekWwqSioShwVtKHh1MxAoGBALuy
UumW+ti3pf6MyukX6eEyGi3GMCXm/LVIJXC4MsYmMdcnLKlknRPxi2Kr5vVZEBtc
4iyRqoMmpOwUDHT6L53oFUyNxfxPm/vzpOr8JmaXzuD4G0Er9mXo2Br7A/80bzPJ
1PtTSmA7Z4zX9Rs0avTNeEpWeg2v97Hi/mAbCm2RAoGBAIDvv0K002WVLugNFY5T
7V08CqbpFTu9+/UtoDykv2cMx15KYVtRhxb5kTFIp5sMOvan5VgoEVSUClFlbbV5
jd7MmwmW+4CqOVa8PA2TCDNDrj+9Sf/2U9Oixyl1xbeUW4vsqwENsUSe+eQgsrUc
ZtANB+i1nvT+eJDH9z/oQ/D7
-----END PRIVATE KEY-----`;

TestRegister.addTests([
    {
        name: "JWE: direct round trip",
        input: "hello",
        expectedOutput: "hello",
        recipeConfig: [
            { op: "JWE Encrypt", args: [DIRECT_KEY, "UTF-8", "dir", "A256GCM"] },
            { op: "JWE Decrypt", args: [DIRECT_KEY, "UTF-8", "dir", "A256GCM"] }
        ]
    },
    {
        name: "JWE: empty payload round trip",
        input: "",
        expectedOutput: "",
        recipeConfig: [
            { op: "JWE Encrypt", args: [DIRECT_KEY, "UTF-8", "dir", "A256GCM"] },
            { op: "JWE Decrypt", args: [DIRECT_KEY, "UTF-8", "dir", "A256GCM"] }
        ]
    },
    {
        name: "JWE: AES-128 key wrap round trip",
        input: "hello",
        expectedOutput: "hello",
        recipeConfig: [
            { op: "JWE Encrypt", args: ["00112233445566778899aabbccddeeff", "Hex", "A128KW", "A128GCM"] },
            { op: "JWE Decrypt", args: ["00112233445566778899aabbccddeeff", "Hex", "A128KW", "A128GCM"] }
        ]
    },
    {
        name: "JWE: AES-256 key wrap round trip",
        input: "hello",
        expectedOutput: "hello",
        recipeConfig: [
            { op: "JWE Encrypt", args: ["00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff", "Hex", "A256KW", "A256GCM"] },
            { op: "JWE Decrypt", args: ["00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff", "Hex", "A256KW", "A256GCM"] }
        ]
    },
    {
        name: "JWE: RSA round trip",
        input: "rsa-secret",
        expectedOutput: "rsa-secret",
        recipeConfig: [
            { op: "JWE Encrypt", args: [PUBLIC_KEY, "PEM", "RSA-OAEP-256", "A256GCM"] },
            { op: "JWE Decrypt", args: [PRIVATE_KEY, "PEM", "RSA-OAEP-256", "A256GCM"] }
        ]
    },
    {
        name: "JWE: decrypt known token",
        input: KNOWN_TOKEN,
        expectedOutput: "hello",
        recipeConfig: [
            { op: "JWE Decrypt", args: [DIRECT_KEY, "UTF-8", "dir", "A256GCM"] }
        ]
    },
    {
        name: "JWE: decode",
        input: KNOWN_TOKEN,
        expectedOutput: JSON.stringify({
            protected: { alg: "dir", enc: "A256GCM" },
            encryptedKey: "",
            iv: "13iM-3PRp5GieOIU",
            ciphertext: "2isx-qA",
            tag: "MVByauzx73qdyrb2s86NLg"
        }, null, 4),
        recipeConfig: [
            { op: "JWE Decode", args: [] }
        ]
    },
    {
        name: "JWE: not a token",
        input: "not-a-jwe",
        expectedOutput: "Input is not a compact JWE.",
        recipeConfig: [
            { op: "JWE Decrypt", args: [DIRECT_KEY, "UTF-8", "dir", "A256GCM"] }
        ]
    },
    {
        name: "JWE: decode rejects a short token",
        input: "not-a-jwe",
        expectedOutput: "Input is not a compact JWE.",
        recipeConfig: [
            { op: "JWE Decode", args: [] }
        ]
    },
    {
        name: "JWE: key length",
        input: "hello",
        expectedOutput: "dir with A256GCM needs a 32-byte key. The key is 5 bytes.",
        recipeConfig: [
            { op: "JWE Encrypt", args: ["short", "UTF-8", "dir", "A256GCM"] }
        ]
    },
    {
        name: "JWE: PEM is only for RSA",
        input: "hello",
        expectedOutput: "PEM keys are only used with RSA-OAEP-256.",
        recipeConfig: [
            { op: "JWE Encrypt", args: [PUBLIC_KEY, "PEM", "dir", "A256GCM"] }
        ]
    }
]);

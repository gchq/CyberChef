/**
 * Parse X.509 certificate tests
 *
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";
import { fromBase64 } from "../../../src/core/lib/Base64.mjs";
import { toHex } from "../../../src/core/lib/Hex.mjs";

const ED25519_V1_CERT = `-----BEGIN CERTIFICATE-----
MIIBCDCBuwIUGW78zw0OL0GptJi++a91dBa7DsQwBQYDK2VwMCcxCzAJBgNVBAYT
AkRFMRgwFgYDVQQDDA93d3cuZXhhbXBsZS5jb20wHhcNMTkwMzMxMTc1MTIyWhcN
MjEwMjI4MTc1MTIyWjAnMQswCQYDVQQGEwJERTEYMBYGA1UEAwwPd3d3LmV4YW1w
bGUuY29tMCowBQYDK2VwAyEAK87g0b8CC1eA5mvKXt9uezZwJYWEyg74Y0xTZEkq
CcwwBQYDK2VwA0EAIIu/aa3Qtr3IE5to/nvWVY9y3ciwG5DnA70X3ALUhFs+U5aL
tfY8sNT1Ng72ht+UBwByuze20UsL9qMsmknQCA==
-----END CERTIFICATE-----`;

const ED25519_V3_CERT = `-----BEGIN CERTIFICATE-----
MIIBQjCB9aADAgECAhRjPJhrdNco5LzpsIs0vSLLaZaZ0DAFBgMrZXAwFzEVMBMG
A1UEAwwMRWQyNTUxOSBUZXN0MB4XDTIzMTAxNTAwMjMwOFoXDTMzMTAxMjAwMjMw
OFowFzEVMBMGA1UEAwwMRWQyNTUxOSBUZXN0MCowBQYDK2VwAyEAELP6AflXwsuZ
5q4NDIO0LP2iCdKRvds4nwsUmRhOw3ijUzBRMB0GA1UdDgQWBBRfxS9q0IemWxkH
4mwAwzr9dQx2xzAfBgNVHSMEGDAWgBRfxS9q0IemWxkH4mwAwzr9dQx2xzAPBgNV
HRMBAf8EBTADAQH/MAUGAytlcANBAI/+03iVq4yJ+DaLVs61w41cVX2UxKvquSzv
lllkpkclM9LH5dLrw4ArdTjS9zAjzY/02WkphHhICHXt3KqZTwI=
-----END CERTIFICATE-----`;

const ED448_V3_CERT = `-----BEGIN CERTIFICATE-----
MIIBijCCAQqgAwIBAgIUZaCS7zEjOnQ7O4KUFym6fJF5vl8wBQYDK2VxMBUxEzAR
BgNVBAMMCkVkNDQ4IFRlc3QwHhcNMjMxMDE1MDAyMzI1WhcNMzMxMDEyMDAyMzI1
WjAVMRMwEQYDVQQDDApFZDQ0OCBUZXN0MEMwBQYDK2VxAzoAVN8kG0TMVyGOu/Ov
BTe8H0Wi4HJrQAlSv4XLwJbkuoi4EeRlEHQwXsNYLZTtY2Jra6AWhbVYYaEAo1Mw
UTAdBgNVHQ4EFgQUJFrepAf9YXrmDMSAzrMeYQmosd0wHwYDVR0jBBgwFoAUJFre
pAf9YXrmDMSAzrMeYQmosd0wDwYDVR0TAQH/BAUwAwEB/zAFBgMrZXEDcwA+YiZj
puFr2aogfV1qg/ixk7qLi25BbKVNR6+7PEUjo7+4yBn9qnLbAHUGnHn7E96pSey9
VkLqpoDNMRcM3Eb6h3AJpQM0oxGj8q9arjDXqJkXgaO2e0tVn8KKVfy7S8qO72Kd
rWzZowcOjnWKhXm7JgA=
-----END CERTIFICATE-----`;

const RSA_SIGNED_BY_ED25519_CERT = `-----BEGIN CERTIFICATE-----
MIIBcDCCASKgAwIBAgIUYICFoH8B8/WlZ7hzR2isnKujHBcwBQYDK2VwMBUxEzAR
BgNVBAMMCkVkMjU1MTkgQ0EwHhcNMjYxMjIxMjAzMzAwWhcNMzYxMjE4MjAzMzAw
WjAlMSMwIQYDVQQDDBpSU0EgbGVhZiBzaWduZWQgYnkgRWQyNTUxOTBcMA0GCSqG
SIb3DQEBAQUAA0sAMEgCQQDEXguLYVyutnQ9ZNt6fD9OkFhHRWR6TBdNYXf8MzOn
89y1qLeIZ0o9Z7l1fylaKByl73vzFQEBtrpbJpo2gWalAgMBAAGjQjBAMB0GA1Ud
DgQWBBQUYTdxHoO09JUHJLezAWiqabVimzAfBgNVHSMEGDAWgBT9f+J6+3amMwft
0EefhOoBA5c2BzAFBgMrZXADQQA/urfzaxestfh4bhsIN3Sh81NjQergA83g/ZKn
zAtYzR/sxTBaCX2NwdMWx9Hhqm1LbusYqQ6sMo+/qi1PZh4B
-----END CERTIFICATE-----`;

const ED25519_V1_DER_HEX = toHex(
    fromBase64(ED25519_V1_CERT.replace(/-----[^-]+-----|\s+/g, ""), null, "byteArray"),
    ""
);

const recipeConfig = [
    {
        op: "Parse X.509 certificate",
        args: ["PEM"],
    },
];

TestRegister.addTests([
    {
        name: "Parse X.509 certificate: Ed25519 v1 certificate",
        input: ED25519_V1_CERT,
        expectedOutput: `Version:          1 (0x00)
Serial number:    145199873994292727444641035716316446078879338180 (0x196efccf0d0e2f41a9b498bef9af757416bb0ec4)
Algorithm ID:     Ed25519
Validity
  Not Before:     31/03/2019 17:51:22 (dd-mm-yyyy hh:mm:ss) (190331175122Z)
  Not After:      28/02/2021 17:51:22 (dd-mm-yyyy hh:mm:ss) (210228175122Z)
Issuer
  C  = DE
  CN = www.example.com
Subject
  C  = DE
  CN = www.example.com
Fingerprints
  MD5:            a698d411c989e171ef108200808862d2
  SHA1:           00d18e7f0b5081b8056eadf6da8a2b16e9e06e9f
  SHA256:         7f7228553417082195fdc80f49ec39d3b31998003a55044c6b64ce6049e7e0ad
Public Key
  Algorithm:      Ed25519
  Length:         256 bits
  pub:            2b:ce:e0:d1:bf:02:0b:57:80:e6:6b:ca:5e:df:6e:7b:
                  36:70:25:85:84:ca:0e:f8:63:4c:53:64:49:2a:09:cc
Certificate Signature
  Algorithm:      Ed25519
  Signature:      20:8b:bf:69:ad:d0:b6:bd:c8:13:9b:68:fe:7b:d6:55:
                  8f:72:dd:c8:b0:1b:90:e7:03:bd:17:dc:02:d4:84:5b:
                  3e:53:96:8b:b5:f6:3c:b0:d4:f5:36:0e:f6:86:df:94:
                  07:00:72:bb:37:b6:d1:4b:0b:f6:a3:2c:9a:49:d0:08

Extensions
`,
        recipeConfig,
    },
    {
        name: "Parse X.509 certificate: Ed25519 v3 certificate with extensions",
        input: ED25519_V3_CERT,
        expectedOutput: `Version:          3 (0x02)
Serial number:    566541408656454459139985388195009685521910110672 (0x633c986b74d728e4bce9b08b34bd22cb699699d0)
Algorithm ID:     Ed25519
Validity
  Not Before:     15/10/2023 00:23:08 (dd-mm-yyyy hh:mm:ss) (231015002308Z)
  Not After:      12/10/2033 00:23:08 (dd-mm-yyyy hh:mm:ss) (331012002308Z)
Issuer
  CN = Ed25519 Test
Subject
  CN = Ed25519 Test
Fingerprints
  MD5:            643a9dff63e6f462871225ecfd9df818
  SHA1:           c76789dc24150070275edc38bfdebcb5fee2362b
  SHA256:         9a0958ef742bba4a367df3af1b3bf0cfe902ceaf4c3fd8c00dc2b0bf1b6d2ae3
Public Key
  Algorithm:      Ed25519
  Length:         256 bits
  pub:            10:b3:fa:01:f9:57:c2:cb:99:e6:ae:0d:0c:83:b4:2c:
                  fd:a2:09:d2:91:bd:db:38:9f:0b:14:99:18:4e:c3:78
Certificate Signature
  Algorithm:      Ed25519
  Signature:      8f:fe:d3:78:95:ab:8c:89:f8:36:8b:56:ce:b5:c3:8d:
                  5c:55:7d:94:c4:ab:ea:b9:2c:ef:96:59:64:a6:47:25:
                  33:d2:c7:e5:d2:eb:c3:80:2b:75:38:d2:f7:30:23:cd:
                  8f:f4:d9:69:29:84:78:48:08:75:ed:dc:aa:99:4f:02

Extensions
  subjectKeyIdentifier :
    5fc52f6ad087a65b1907e26c00c33afd750c76c7
  authorityKeyIdentifier :
    kid=5fc52f6ad087a65b1907e26c00c33afd750c76c7
  basicConstraints CRITICAL:
    cA=true
`,
        recipeConfig,
    },
    {
        name: "Parse X.509 certificate: Ed448 v3 certificate with extensions",
        input: ED448_V3_CERT,
        expectedOutput: `Version:          3 (0x02)
Serial number:    580188986871519510522561440450157770337850867295 (0x65a092ef31233a743b3b82941729ba7c9179be5f)
Algorithm ID:     Ed448
Validity
  Not Before:     15/10/2023 00:23:25 (dd-mm-yyyy hh:mm:ss) (231015002325Z)
  Not After:      12/10/2033 00:23:25 (dd-mm-yyyy hh:mm:ss) (331012002325Z)
Issuer
  CN = Ed448 Test
Subject
  CN = Ed448 Test
Fingerprints
  MD5:            d4939e236221c0645b21cfaa1d028821
  SHA1:           d1f79ff7213ea8a50c246ee68c3d5f1311c34189
  SHA256:         b12876309ac9b466998efd9fcc0a4f01594b02976664ce935446088731fcf7b7
Public Key
  Algorithm:      Ed448
  Length:         456 bits
  pub:            54:df:24:1b:44:cc:57:21:8e:bb:f3:af:05:37:bc:1f:
                  45:a2:e0:72:6b:40:09:52:bf:85:cb:c0:96:e4:ba:88:
                  b8:11:e4:65:10:74:30:5e:c3:58:2d:94:ed:63:62:6b:
                  6b:a0:16:85:b5:58:61:a1:00
Certificate Signature
  Algorithm:      Ed448
  Signature:      3e:62:26:63:a6:e1:6b:d9:aa:20:7d:5d:6a:83:f8:b1:
                  93:ba:8b:8b:6e:41:6c:a5:4d:47:af:bb:3c:45:23:a3:
                  bf:b8:c8:19:fd:aa:72:db:00:75:06:9c:79:fb:13:de:
                  a9:49:ec:bd:56:42:ea:a6:80:cd:31:17:0c:dc:46:fa:
                  87:70:09:a5:03:34:a3:11:a3:f2:af:5a:ae:30:d7:a8:
                  99:17:81:a3:b6:7b:4b:55:9f:c2:8a:55:fc:bb:4b:ca:
                  8e:ef:62:9d:ad:6c:d9:a3:07:0e:8e:75:8a:85:79:bb:
                  26:00

Extensions
  subjectKeyIdentifier :
    245adea407fd617ae60cc480ceb31e6109a8b1dd
  authorityKeyIdentifier :
    kid=245adea407fd617ae60cc480ceb31e6109a8b1dd
  basicConstraints CRITICAL:
    cA=true
`,
        recipeConfig,
    },
    {
        name: "Parse X.509 certificate: RSA certificate signed with Ed25519",
        input: RSA_SIGNED_BY_ED25519_CERT,
        expectedOutput: `Version:          3 (0x02)
Serial number:    550929249932530241400623310385060117322047626263 (0x608085a07f01f3f5a567b8734768ac9caba31c17)
Algorithm ID:     Ed25519
Validity
  Not Before:     21/12/2026 20:33:00 (dd-mm-yyyy hh:mm:ss) (261221203300Z)
  Not After:      18/12/2036 20:33:00 (dd-mm-yyyy hh:mm:ss) (361218203300Z)
Issuer
  CN = Ed25519 CA
Subject
  CN = RSA leaf signed by Ed25519
Fingerprints
  MD5:            8d24454eda08c567505de3f7ea3c3883
  SHA1:           5befc190ddace1b1faece50d8e1cb3960d8502f8
  SHA256:         c5203065464826fd61c36f14b452effed4a8588c6e83859fa45b54f91c135a2c
Public Key
  Algorithm:      RSA
  Length:         512 bits
  Modulus:        c4:5e:0b:8b:61:5c:ae:b6:74:3d:64:db:7a:7c:3f:4e:
                  90:58:47:45:64:7a:4c:17:4d:61:77:fc:33:33:a7:f3:
                  dc:b5:a8:b7:88:67:4a:3d:67:b9:75:7f:29:5a:28:1c:
                  a5:ef:7b:f3:15:01:01:b6:ba:5b:26:9a:36:81:66:a5
  Exponent:       65537 (0x10001)
Certificate Signature
  Algorithm:      Ed25519
  Signature:      3f:ba:b7:f3:6b:17:ac:b5:f8:78:6e:1b:08:37:74:a1:
                  f3:53:63:41:ea:e0:03:cd:e0:fd:92:a7:cc:0b:58:cd:
                  1f:ec:c5:30:5a:09:7d:8d:c1:d3:16:c7:d1:e1:aa:6d:
                  4b:6e:eb:18:a9:0e:ac:32:8f:bf:aa:2d:4f:66:1e:01

Extensions
  subjectKeyIdentifier :
    146137711e83b4f4950724b7b30168aa69b5629b
  authorityKeyIdentifier :
    kid=fd7fe27afb76a63307edd0479f84ea0103973607
`,
        recipeConfig,
    },
    {
        name: "Parse X.509 certificate: rejects Ed25519 DER Hex with non-hex key bytes",
        input: ED25519_V1_DER_HEX.replace("2bcee0d1", "zzzzzzzz"),
        expectedOutput: "Parse X.509 certificate - unsupported PKCS#8 public key hex",
        expectedError: true,
        recipeConfig: [
            {
                op: "Parse X.509 certificate",
                args: ["DER Hex"],
            },
        ],
    },
    {
        name: "Parse X.509 certificate: rejects Ed25519 SPKI with non-zero unused bits",
        input: ED25519_V1_DER_HEX.replace("0321002bcee0", "0321012bcee0"),
        expectedOutput: "Parse X.509 certificate - unsupported PKCS#8 public key hex",
        expectedError: true,
        recipeConfig: [
            {
                op: "Parse X.509 certificate",
                args: ["DER Hex"],
            },
        ],
    },
]);

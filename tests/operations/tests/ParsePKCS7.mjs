/**
 * Parse PKCS7 / CMS tests
 *
 * Fixtures were generated with OpenSSL 4.1 using an EC P-256 CA ("PKCS7 Test CA"), a signer certificate
 * issued by it with serial 0x1001 ("PKCS7 Test Signer"), a TSA certificate with serial 0x3003, a
 * self-signed RSA recipient ("PKCS7 Test Recipient", serial 0x2002) and a self-signed EC recipient
 * ("PKCS7 Test EC Recipient", serial 0x2003). The message (msg.txt) is "Hello, CyberChef!".
 *
 * @author Ajay Raghav
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";

// openssl ca -gencrl -out crl.pem (after revoking the signer certificate)
// openssl crl2pkcs7 -in crl.pem -certfile chain.pem
const P7B_WITH_CRL = `-----BEGIN PKCS7-----
MIIDzQYJKoZIhvcNAQcCoIIDvjCCA7oCAQExADALBgkqhkiG9w0BBwGgggLUMIIB
aTCCAQ6gAwIBAgICEAEwCgYIKoZIzj0EAwIwGDEWMBQGA1UEAwwNUEtDUzcgVGVz
dCBDQTAgFw0yNjEyMjcxOTU3NTNaGA8yMTI2MTIwMzE5NTc1M1owHDEaMBgGA1UE
AwwRUEtDUzcgVGVzdCBTaWduZXIwWTATBgcqhkjOPQIBBggqhkjOPQMBBwNCAASJ
nIAaH2G5cpcljFFmqqhQCqhJQlpTEzkuNrxxU/lMeFeTA39G+KFLhfuvzRyX0KTM
CBw6Zkq3ZxcZ1nxRoc+Oo0IwQDAdBgNVHQ4EFgQUq4H58o2xXLn6Z88sBX8CWwwv
pRAwHwYDVR0jBBgwFoAUGCOH3aIoz2g49G49H8CEZW652OgwCgYIKoZIzj0EAwID
SQAwRgIhALsGVd1b9ZBB5c4NlzVwmbllQaCmMMbVcrqeeabYnte9AiEAyPhwUZ52
BU2DkF1Y3K5z79cqM2FYK2WPX/p7oC4ppkswggFjMIIBCaADAgECAgEKMAoGCCqG
SM49BAMCMBgxFjAUBgNVBAMMDVBLQ1M3IFRlc3QgQ0EwIBcNMjYxMjI3MTk1NzUz
WhgPMjEyNjEyMDMxOTU3NTNaMBgxFjAUBgNVBAMMDVBLQ1M3IFRlc3QgQ0EwWTAT
BgcqhkjOPQIBBggqhkjOPQMBBwNCAATzadFlRUwgW2+F69c4T7mCEA3a0nBbR1/k
2kHBaMxcLd1fcLDNw4KOHmWOceAAloWVf/3V2xMhsHyA89s19jHzo0IwQDAdBgNV
HQ4EFgQUGCOH3aIoz2g49G49H8CEZW652OgwDwYDVR0TAQH/BAUwAwEB/zAOBgNV
HQ8BAf8EBAMCAYYwCgYIKoZIzj0EAwIDSAAwRQIgC/5BYqxHS+K2qxgGJ3uTA/zK
EBBbIa45MAGLtmrcwdsCIQD/w8hECqCDCKrLL0j46ZPg7ih6u8+LROPN2Xs7YEN+
EaGByzCByDBwAgEBMAoGCCqGSM49BAMCMBgxFjAUBgNVBAMMDVBLQ1M3IFRlc3Qg
Q0EXDTI2MTIyNzE5NTc1M1oYDzIxMjYxMjAzMTk1NzUzWjAVMBMCAhABFw0yNjEy
MjcxOTU3NTNaoA4wDDAKBgNVHRQEAwIBATAKBggqhkjOPQQDAgNIADBFAiEAq3t0
d55bFFQdU1DNR/CHFa21Mr100Ia7s5cOqc4/NEwCIGKWi9hEj9/iKrz/Ocars0ws
XiKASA/kri+bjJl4uQdWMQA=
-----END PKCS7-----`;

// openssl cms -sign -binary -nodetach -nocerts -in msg.txt -signer signer.pem -inkey signer.key -outform PEM -md sha256
// (Base64 body of the "-----BEGIN CMS-----" output)
const ATTACHED_SIGNATURE_B64 = `MIIBhAYJKoZIhvcNAQcCoIIBdTCCAXECAQExDTALBglghkgBZQMEAgEwIAYJKoZI
hvcNAQcBoBMEEUhlbGxvLCBDeWJlckNoZWYhMYIBOTCCATUCAQEwHjAYMRYwFAYD
VQQDDA1QS0NTNyBUZXN0IENBAgIQATALBglghkgBZQMEAgGgga0wGAYJKoZIhvcN
AQkDMQsGCSqGSIb3DQEHATAcBgkqhkiG9w0BCQUxDxcNMjYxMjI3MTk1ODEwWjAv
BgkqhkiG9w0BCQQxIgQgqMsr5OzjJNSId3vYouUBFVHpqAdGEULnafvbrvfYodMw
QgYJKoZIhvcNAQkPMTUwMzALBglghkgBZQMEASowCwYJYIZIAWUDBAEWMAsGCWCG
SAFlAwQBAjAKBggqhkiG9w0DBzAKBggqhkjOPQQDAgRHMEUCIDL87cYDu+K8c7BC
e4/DGcOU28jO+Qd4Chhsd27VNGKFAiEAx1DO8L6yqNyk5YZegsoOKkVhCvuuFIcE
/KLN5/0ThEA=`;

// openssl cms -sign -binary -nodetach -nocerts -noattr -keyid -in msg.txt -signer signer.pem -inkey signer.key -outform DER -md sha256 | xxd -p
const KEYID_SIGNATURE_HEX = `3081c506092a864886f70d010702a081b73081b4020103310d300b0609608648
016503040201302006092a864886f70d010701a013041148656c6c6f2c204379
6265724368656621317e307c0201038014ab81f9f28db15cb9fa67cf2c057f02
5b0c2fa510300b0609608648016503040201300a06082a8648ce3d0403020448
3046022100cd08c4e13888f752d78780eee11ecb47701c4fb171cac0b5afb658
de1672146e022100a23fb5c74d7bc7c5a84747070a5fa7d7ef0c8871e52beb2b
069d68adc1eed421`;

// BER with indefinite lengths and a constructed OCTET STRING:
// openssl cms -sign -binary -nodetach -nocerts -noattr -stream -in msg.txt -signer signer.pem -inkey signer.key -outform DER -md sha256 | xxd -p
const STREAMED_SIGNATURE_HEX = `308006092a864886f70d010702a0803080020101310d300b0609608648016503
040201308006092a864886f70d010701a0802480041148656c6c6f2c20437962
65724368656621000000000000318189308186020101301e3018311630140603
5504030c0d504b435337205465737420434102021001300b0609608648016503
040201300a06082a8648ce3d04030204483046022100e93ba9c9890b70091774
877626dac85c7cabb560c1cb8491666e3b0ee8952d66022100a70f50d9d7c48d
1c75ca73a0f1a9fd00c5d48a5a08ab3d32185b55e8578a2564000000000000`;

// openssl cms -encrypt -binary -stream -aes-128-cbc -in msg.txt -outform DER recipient.pem | xxd -p
const STREAMED_ENVELOPED_HEX = `308006092a864886f70d010703a08030800201003181bf3081bc020100302530
1f311d301b06035504030c14504b435337205465737420526563697069656e74
02022002300d06092a864886f70d0101010500048180c628866402bb5e6b0933
23a8b148078999b0a0fcab48a7e6c53e708167dc32fd65a62f0bc6b7a0fe2b85
d4b230ea55c990aa36578a947c35f101f533345bc3f50b12b72734bc33529be6
618dd0d1697e4e4c1e5e4f999005327d641c772afe256bbb28becd34d68483b3
6705597f1692d4aeb268dba56720bb48b98638f0091e308006092a864886f70d
010701301d06096086480165030401020410c73710587070f48a2d82d3424113
2619a0800410c59cdd97db427d178f09a3d7de49260604109512cf47b83dca80
37770526002d577b00000000000000000000`;

// openssl cms -encrypt -binary -aes-256-cbc -in msg.txt -recip recipient.pem -recip ec_recipient.pem \
//   -secretkey 000102030405060708090a0b0c0d0e0f -secretkeyid 0a0b0c0d -pwri_password CyberChef -outform DER | xxd -p
const MULTI_RECIPIENT_ENVELOPED_HEX = `308202c106092a864886f70d010703a08202b2308202ae020103318202593081
bc0201003025301f311d301b06035504030c14504b4353372054657374205265
63697069656e7402022002300d06092a864886f70d010101050004818065f742
d619b8a157687b9040edb39ee828d49c0e37c84feb4ce0c9a4ea000380e13c7a
29a4b228c5a12eeddbe0c80890c479069233af3e3e655dbb35b5d9f572a17294
afaeea92982e910feba938b2fc3b9b962620f17b8d5578d70647ab785b0b974c
95963bf17fe776d0575bce2e0b47ba4931a48a6cfb9d02fd33c2b7c008a181c8
020103a051a14f300906072a8648ce3d020103420004a9b82faf68b177bc0476
a7e241afd559b990a79cabbb86a29b9b57eabd730cf11a816df9c35286c43b50
83ca21d3f679f3bb3fa7027c263c80c42fad8bc6c58e301806092b8105108648
3f0002300b060960864801650304012d30563054302830223120301e06035504
030c17504b435337205465737420454320526563697069656e74020220030428
3846efb09b233736fc8456792d317bdefa33bb52f0ce77e50de71fab36461899
9589b545e43a2af6a242020104300604040a0b0c0d300b060960864801650304
010504285a6bdbf062b8242ee9713208345705253f8e8e8a15923bf3ef2bf33d
3fe0486cc1675c2a2ac98030a38188020100a02306092a864886f70d01050c30
1604109c3b9a4ce1c2db5c30e3cfbc325e252f02020800302c060b2a864886f7
0d0109100309301d060960864801650304012a04107c38c03010b56e590bda26
8ea047d37204308fb1d1d81866e509d48ca92a349957dc866437f96db30e4057
2caa9c3d7c209272a004b31dcc0852644294df984070a0304c06092a864886f7
0d010701301d060960864801650304012a04104bd21b5e3de894ad13ce41efc6
08c71980206c6e00e22da0ad3774ff1f938d951bc2ab99dab9a73200e61cc7b8
1619d17495`;

// The attached signature above (without smimeCapabilities) with two unsigned attributes added: an RFC 5652
// counterSignature over the signature value, and an RFC 3161 timeStampToken from
//   openssl ts -query -data sigvalue.bin -sha256 -no_nonce -out req.tsq
//   openssl ts -reply -queryfile req.tsq -signer tsa.pem -inkey signer.key -token_out -out tst.der
const TIMESTAMPED_SIGNATURE_B64 = `MIIEDgYJKoZIhvcNAQcCoIID/zCCA/sCAQExDTALBglghkgBZQMEAgEwIAYJKoZI
hvcNAQcBoBMEEUhlbGxvLCBDeWJlckNoZWYhMYIDwzCCA78CAQEwHjAYMRYwFAYD
VQQDDA1QS0NTNyBUZXN0IENBAgIQATALBglghkgBZQMEAgGgaTAYBgkqhkiG9w0B
CQMxCwYJKoZIhvcNAQcBMBwGCSqGSIb3DQEJBTEPFw0yNjEyMjcxOTU4NTdaMC8G
CSqGSIb3DQEJBDEiBCCoyyvk7OMk1Ih3e9ii5QEVUemoB0YRQudp+9uu99ih0zAK
BggqhkjOPQQDAgRHMEUCIGso0VQyWFA/3pT9sVhVxnF/9KHt5sVd9OY/ZHITJ/HA
AiEAm4e0NrWaiqPBpKo+ClGocBO5HTLOK3bWmmSe+K1oOzmhggLLMIHoBgkqhkiG
9w0BCQYxgdowgdcCAQEwHjAYMRYwFAYDVQQDDA1QS0NTNyBUZXN0IENBAgIQATAL
BglghkgBZQMEAgGgTzAcBgkqhkiG9w0BCQUxDxcNMjYxMjI3MTIwMDAwWjAvBgkq
hkiG9w0BCQQxIgQg7whAjDx7SkYiNvR+3Zu2yujtwoSHrdPP9RSRWbDP0E0wCgYI
KoZIzj0EAwIESDBGAiEAv+jdGAmCqrvs4SRIHqH0aXB0sNN5twQlxBkAgXt+J5cC
IQCk+I6+p7eMe33WV+VFlDOPHl81yvzCyjRuVmAzgObH5DCCAdwGCyqGSIb3DQEJ
EAIOMYIByzCCAccGCSqGSIb3DQEHAqCCAbgwggG0AgEDMQ8wDQYJYIZIAWUDBAIB
BQAwaAYLKoZIhvcNAQkQAQSgWQRXMFUCAQEGBCoDBAEwMTANBglghkgBZQMEAgEF
AAQg7whAjDx7SkYiNvR+3Zu2yujtwoSHrdPP9RSRWbDP0E0CAQIYDzIwMjYxMjI3
MTk1ODU4WjADAgEBMYIBMjCCAS4CAQEwHjAYMRYwFAYDVQQDDA1QS0NTNyBUZXN0
IENBAgIwAzANBglghkgBZQMEAgEFAKCBpDAaBgkqhkiG9w0BCQMxDQYLKoZIhvcN
AQkQAQQwHAYJKoZIhvcNAQkFMQ8XDTI2MTIyNzE5NTg1OFowLwYJKoZIhvcNAQkE
MSIEIItY1UjEy+kZkyeoEOf4dW9V9AXTiEVWR8lumopEsyXwMDcGCyqGSIb3DQEJ
EAIvMSgwJjAkMCIEIOtmtw8VoDabAHBtsa5SZWy76wsv7pbUmzugngkSe3TrMAoG
CCqGSM49BAMCBEcwRQIhAMJjDnpJ6MRa1pG0hze1LnZeCWfnJREPT8BxbnCxHbep
AiBmOp1d3Jq+feAgpTvMksJ34nhQoWEev6zGNxK9FetQSg==`;

// As above, but with five nested counterSignatures (each one countersigning the previous signature)
const NESTED_COUNTERSIGNATURES_B64 = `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`;

// openssl cms -digest_create -binary -in msg.txt -md sha256 -outform PEM
const DIGESTED_DATA = `-----BEGIN CMS-----
MGMGCSqGSIb3DQEHBaBWMFQCAQAwCwYJYIZIAWUDBAIBMCAGCSqGSIb3DQEHAaAT
BBFIZWxsbywgQ3liZXJDaGVmIQQgqMsr5OzjJNSId3vYouUBFVHpqAdGEULnafvb
rvfYodM=
-----END CMS-----`;

// openssl cms -EncryptedData_encrypt -binary -aes-192-cbc -secretkey 000102030405060708090a0b0c0d0e0f1011121314151617 -in msg.txt -outform PEM
const ENCRYPTED_DATA = `-----BEGIN CMS-----
MGAGCSqGSIb3DQEHBqBTMFECAQAwTAYJKoZIhvcNAQcBMB0GCWCGSAFlAwQBFgQQ
3nrsyiXfLDGcv9nLAUahuoAguUTWdwpCu7JKv9aOpBQd5/92JPoda1m+irMgAXkT
sV8=
-----END CMS-----`;

const CA_CERT = `-----BEGIN CERTIFICATE-----
MIIBYzCCAQmgAwIBAgIBCjAKBggqhkjOPQQDAjAYMRYwFAYDVQQDDA1QS0NTNyBU
ZXN0IENBMCAXDTI2MTIyNzE5NTc1M1oYDzIxMjYxMjAzMTk1NzUzWjAYMRYwFAYD
VQQDDA1QS0NTNyBUZXN0IENBMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE82nR
ZUVMIFtvhevXOE+5ghAN2tJwW0df5NpBwWjMXC3dX3CwzcOCjh5ljnHgAJaFlX/9
1dsTIbB8gPPbNfYx86NCMEAwHQYDVR0OBBYEFBgjh92iKM9oOPRuPR/AhGVuudjo
MA8GA1UdEwEB/wQFMAMBAf8wDgYDVR0PAQH/BAQDAgGGMAoGCCqGSM49BAMCA0gA
MEUCIAv+QWKsR0vitqsYBid7kwP8yhAQWyGuOTABi7Zq3MHbAiEA/8PIRAqggwiq
yy9I+OmT4O4oervPi0Tjzdl7O2BDfhE=
-----END CERTIFICATE-----`;

TestRegister.addTests([
    {
        name: "Parse PKCS7 / CMS: certificates-only p7b with CRL",
        input: P7B_WITH_CRL,
        expectedMatch: new RegExp([
            "^Content Type:     signedData \\(1\\.2\\.840\\.113549\\.1\\.7\\.2\\)\nVersion:          1\nDigest Algorithms \\(0\\)\n" +
                "Encapsulated Content\n  Content Type:     data \\(1\\.2\\.840\\.113549\\.1\\.7\\.1\\)\n  Content:          absent\n" +
                "Certificates \\(2\\)\n  Certificate 1:\n    Version:          3 \\(0x02\\)\n    Serial number:    4097 \\(0x1001\\)\n",
            "    Issuer\n      CN = PKCS7 Test CA\n    Subject\n      CN = PKCS7 Test Signer\n    Fingerprints\n",
            "      SHA256:         74c2cfca28329eb61e3f9f2645f7f872bd4a337da1e749a994f642765875f42d\n",
            "  Certificate 2:\n    Version:          3 \\(0x02\\)\n    Serial number:    10 \\(0x0a\\)\n",
            "    Subject\n      CN = PKCS7 Test CA\n",
            "\nCRLs \\(1\\)\n  CRL 1:\n    Issuer\n      CN = PKCS7 Test CA\n" +
                "    This Update:      27/12/2026 19:57:53 \\(dd-mm-yyyy hh:mm:ss\\) \\(261227195753Z\\)\n" +
                "    Revoked:          1\nSigner Infos \\(0\\)$",
        ].join("[\\s\\S]*")),
        recipeConfig: [{op: "Parse PKCS7 / CMS", args: ["PEM"]}],
    },
    {
        name: "Parse PKCS7 / CMS: attached signature with signed attributes as Base64",
        input: ATTACHED_SIGNATURE_B64,
        expectedOutput: `Content Type:     signedData (1.2.840.113549.1.7.2)
Version:          1
Digest Algorithms (1)
  sha256 (2.16.840.1.101.3.4.2.1)
Encapsulated Content
  Content Type:     data (1.2.840.113549.1.7.1)
  Content:          17 bytes
                    48:65:6c:6c:6f:2c:20:43:79:62:65:72:43:68:65:66:
                    21
Certificates (0)
CRLs (0)
Signer Infos (1)
  Signer 1:
    Version:          1
    Issuer
      CN = PKCS7 Test CA
    Serial number:    4097 (0x1001)
    Digest Algorithm: sha256 (2.16.840.1.101.3.4.2.1)
    Signed Attributes
      contentType (1.2.840.113549.1.9.3):
        data (1.2.840.113549.1.7.1)
      signingTime (1.2.840.113549.1.9.5):
        27/12/2026 19:58:10 (dd-mm-yyyy hh:mm:ss) (261227195810Z)
      messageDigest (1.2.840.113549.1.9.4):
        a8:cb:2b:e4:ec:e3:24:d4:88:77:7b:d8:a2:e5:01:15:
        51:e9:a8:07:46:11:42:e7:69:fb:db:ae:f7:d8:a1:d3
      smimeCapabilities (1.2.840.113549.1.9.15):
        aes256-CBC (2.16.840.1.101.3.4.1.42)
        aes192-CBC (2.16.840.1.101.3.4.1.22)
        aes128-CBC (2.16.840.1.101.3.4.1.2)
        des-EDE3-CBC (1.2.840.113549.3.7)
    Signature Algorithm: SHA256withECDSA (1.2.840.10045.4.3.2)
    Signature:        30:45:02:20:32:fc:ed:c6:03:bb:e2:bc:73:b0:42:7b:
                      8f:c3:19:c3:94:db:c8:ce:f9:07:78:0a:18:6c:77:6e:
                      d5:34:62:85:02:21:00:c7:50:ce:f0:be:b2:a8:dc:a4:
                      e5:86:5e:82:ca:0e:2a:45:61:0a:fb:ae:14:87:04:fc:
                      a2:cd:e7:fd:13:84:40`,
        recipeConfig: [{op: "Parse PKCS7 / CMS", args: ["Base64"]}],
    },
    {
        name: "Parse PKCS7 / CMS: SubjectKeyIdentifier signer as DER hex",
        input: KEYID_SIGNATURE_HEX,
        expectedOutput: `Content Type:     signedData (1.2.840.113549.1.7.2)
Version:          3
Digest Algorithms (1)
  sha256 (2.16.840.1.101.3.4.2.1)
Encapsulated Content
  Content Type:     data (1.2.840.113549.1.7.1)
  Content:          17 bytes
                    48:65:6c:6c:6f:2c:20:43:79:62:65:72:43:68:65:66:
                    21
Certificates (0)
CRLs (0)
Signer Infos (1)
  Signer 1:
    Version:          3
    Subject Key ID:   ab:81:f9:f2:8d:b1:5c:b9:fa:67:cf:2c:05:7f:02:5b:
                      0c:2f:a5:10
    Digest Algorithm: sha256 (2.16.840.1.101.3.4.2.1)
    Signature Algorithm: SHA256withECDSA (1.2.840.10045.4.3.2)
    Signature:        30:46:02:21:00:cd:08:c4:e1:38:88:f7:52:d7:87:80:
                      ee:e1:1e:cb:47:70:1c:4f:b1:71:ca:c0:b5:af:b6:58:
                      de:16:72:14:6e:02:21:00:a2:3f:b5:c7:4d:7b:c7:c5:
                      a8:47:47:07:0a:5f:a7:d7:ef:0c:88:71:e5:2b:eb:2b:
                      06:9d:68:ad:c1:ee:d4:21`,
        recipeConfig: [{op: "Parse PKCS7 / CMS", args: ["DER Hex"]}],
    },
    {
        name: "Parse PKCS7 / CMS: BER indefinite-length signature",
        input: STREAMED_SIGNATURE_HEX,
        expectedMatch: new RegExp([
            "  Content Type:     data \\(1\\.2\\.840\\.113549\\.1\\.7\\.1\\)\n  Content:          17 bytes\n" +
                " {20}48:65:6c:6c:6f:2c:20:43:79:62:65:72:43:68:65:66:\n {20}21\n",
            "    Serial number:    4097 \\(0x1001\\)\n",
            "    Signature:        30:46:02:21:00:e9:3b:a9:c9:89:0b:70:09:17:74:87:\n",
        ].join("[\\s\\S]*")),
        recipeConfig: [{op: "Parse PKCS7 / CMS", args: ["DER Hex"]}],
    },
    {
        name: "Parse PKCS7 / CMS: BER indefinite-length EnvelopedData as raw bytes",
        input: STREAMED_ENVELOPED_HEX,
        expectedMatch: /^Content Type: {5}envelopedData[\s\S]*Serial number: {4}8194 \(0x2002\)[\s\S]*\n {2}Algorithm: {8}aes128-CBC \(2\.16\.840\.1\.101\.3\.4\.1\.2\)\n {2}IV: {15}c7:37:10:58:70:70:f4:8a:2d:82:d3:42:41:13:26:19\n {2}Encrypted Data: {3}32 bytes$/,
        recipeConfig: [
            {op: "From Hex", args: ["Auto"]},
            {op: "Parse PKCS7 / CMS", args: ["Raw"]}
        ],
    },
    {
        name: "Parse PKCS7 / CMS: EnvelopedData with ktri, kari, kekri and pwri recipients",
        input: MULTI_RECIPIENT_ENVELOPED_HEX,
        expectedOutput: `Content Type:     envelopedData (1.2.840.113549.1.7.3)
Version:          3
Recipient Infos (4)
  Recipient 1:
    Type:             KeyTransRecipientInfo
    Version:          0
    Issuer
      CN = PKCS7 Test Recipient
    Serial number:    8194 (0x2002)
    Key Encryption:   rsaEncryption (1.2.840.113549.1.1.1)
    Encrypted Key:    65:f7:42:d6:19:b8:a1:57:68:7b:90:40:ed:b3:9e:e8:
                      28:d4:9c:0e:37:c8:4f:eb:4c:e0:c9:a4:ea:00:03:80:
                      e1:3c:7a:29:a4:b2:28:c5:a1:2e:ed:db:e0:c8:08:90:
                      c4:79:06:92:33:af:3e:3e:65:5d:bb:35:b5:d9:f5:72:
                      a1:72:94:af:ae:ea:92:98:2e:91:0f:eb:a9:38:b2:fc:
                      3b:9b:96:26:20:f1:7b:8d:55:78:d7:06:47:ab:78:5b:
                      0b:97:4c:95:96:3b:f1:7f:e7:76:d0:57:5b:ce:2e:0b:
                      47:ba:49:31:a4:8a:6c:fb:9d:02:fd:33:c2:b7:c0:08
  Recipient 2:
    Type:             KeyAgreeRecipientInfo
    Version:          3
    Key Encryption:   dhSinglePass-stdDH-sha1kdf-scheme (1.3.133.16.840.63.0.2)
    Key Wrap:         aes256-wrap (2.16.840.1.101.3.4.1.45)
    Recipient Encrypted Keys (1)
      Issuer
        CN = PKCS7 Test EC Recipient
      Serial number:    8195 (0x2003)
      Encrypted Key:    38:46:ef:b0:9b:23:37:36:fc:84:56:79:2d:31:7b:de:
                        fa:33:bb:52:f0:ce:77:e5:0d:e7:1f:ab:36:46:18:99:
                        95:89:b5:45:e4:3a:2a:f6
  Recipient 3:
    Type:             KEKRecipientInfo
    Version:          4
    KEK ID:           0a:0b:0c:0d
    Key Encryption:   aes128-wrap (2.16.840.1.101.3.4.1.5)
    Encrypted Key:    5a:6b:db:f0:62:b8:24:2e:e9:71:32:08:34:57:05:25:
                      3f:8e:8e:8a:15:92:3b:f3:ef:2b:f3:3d:3f:e0:48:6c:
                      c1:67:5c:2a:2a:c9:80:30
  Recipient 4:
    Type:             PasswordRecipientInfo
    Version:          0
    Key Derivation:   pkcs5PBKDF2 (1.2.840.113549.1.5.12)
    Key Encryption:   pwriKEK (1.2.840.113549.1.9.16.3.9)
    Key Wrap:         aes256-CBC (2.16.840.1.101.3.4.1.42)
    Encrypted Key:    8f:b1:d1:d8:18:66:e5:09:d4:8c:a9:2a:34:99:57:dc:
                      86:64:37:f9:6d:b3:0e:40:57:2c:aa:9c:3d:7c:20:92:
                      72:a0:04:b3:1d:cc:08:52:64:42:94:df:98:40:70:a0
Encrypted Content
  Content Type:     data (1.2.840.113549.1.7.1)
  Algorithm:        aes256-CBC (2.16.840.1.101.3.4.1.42)
  IV:               4b:d2:1b:5e:3d:e8:94:ad:13:ce:41:ef:c6:08:c7:19
  Encrypted Data:   32 bytes`,
        recipeConfig: [{op: "Parse PKCS7 / CMS", args: ["DER Hex"]}],
    },
    {
        name: "Parse PKCS7 / CMS: countersignature and RFC 3161 timestamp",
        input: TIMESTAMPED_SIGNATURE_B64,
        expectedMatch: new RegExp([
            "    Unsigned Attributes\n      counterSignature \\(1\\.2\\.840\\.113549\\.1\\.9\\.6\\):\n        Version:          1\n" +
                "        Issuer\n          CN = PKCS7 Test CA\n        Serial number:    4097 \\(0x1001\\)\n",
            "          signingTime \\(1\\.2\\.840\\.113549\\.1\\.9\\.5\\):\n            27/12/2026 12:00:00",
            "      timeStampToken \\(1\\.2\\.840\\.113549\\.1\\.9\\.16\\.2\\.14\\):\n        Content Type:     signedData \\(1\\.2\\.840\\.113549\\.1\\.7\\.2\\)\n",
            "          Content Type:     tSTInfo \\(1\\.2\\.840\\.113549\\.1\\.9\\.16\\.1\\.4\\)\n          Content\n            Version:          1\n" +
                "            Policy:           1\\.2\\.3\\.4\\.1\n            Hash Algorithm:   sha256 \\(2\\.16\\.840\\.1\\.101\\.3\\.4\\.2\\.1\\)\n" +
                "            Message Imprint:  ef:08:40:8c:3c:7b:4a:46:22:36:f4:7e:dd:9b:b6:ca:\n {30}e8:ed:c2:84:87:ad:d3:cf:f5:14:91:59:b0:cf:d0:4d\n" +
                "            Serial number:    2\n            Time:             27/12/2026 19:58:58 \\(dd-mm-yyyy hh:mm:ss\\) \\(20261227195858Z\\)\n",
            "            Serial number:    12291 \\(0x3003\\)\n",
        ].join("[\\s\\S]*")),
        recipeConfig: [{op: "Parse PKCS7 / CMS", args: ["Base64"]}],
    },
    {
        name: "Parse PKCS7 / CMS: nesting limit for countersignatures",
        input: NESTED_COUNTERSIGNATURES_B64,
        expectedMatch: /\n {22}counterSignature \(1\.2\.840\.113549\.1\.9\.6\):\n {24}Nesting too deep$/,
        recipeConfig: [{op: "Parse PKCS7 / CMS", args: ["Base64"]}],
    },
    {
        name: "Parse PKCS7 / CMS: DigestedData",
        input: DIGESTED_DATA,
        expectedOutput: `Content Type:     digestedData (1.2.840.113549.1.7.5)
Version:          0
Digest Algorithm: sha256 (2.16.840.1.101.3.4.2.1)
Encapsulated Content
  Content Type:     data (1.2.840.113549.1.7.1)
  Content:          17 bytes
                    48:65:6c:6c:6f:2c:20:43:79:62:65:72:43:68:65:66:
                    21
Digest:           a8:cb:2b:e4:ec:e3:24:d4:88:77:7b:d8:a2:e5:01:15:
                  51:e9:a8:07:46:11:42:e7:69:fb:db:ae:f7:d8:a1:d3`,
        recipeConfig: [{op: "Parse PKCS7 / CMS", args: ["PEM"]}],
    },
    {
        name: "Parse PKCS7 / CMS: EncryptedData",
        input: ENCRYPTED_DATA,
        expectedOutput: `Content Type:     encryptedData (1.2.840.113549.1.7.6)
Version:          0
Encrypted Content
  Content Type:     data (1.2.840.113549.1.7.1)
  Algorithm:        aes192-CBC (2.16.840.1.101.3.4.1.22)
  IV:               de:7a:ec:ca:25:df:2c:31:9c:bf:d9:cb:01:46:a1:ba
  Encrypted Data:   32 bytes`,
        recipeConfig: [{op: "Parse PKCS7 / CMS", args: ["PEM"]}],
    },
    {
        name: "Parse PKCS7 / CMS: empty input",
        input: "",
        expectedOutput: "No input",
        recipeConfig: [{op: "Parse PKCS7 / CMS", args: ["PEM"]}],
    },
    {
        name: "Parse PKCS7 / CMS: non-PKCS7 PEM",
        input: CA_CERT,
        expectedOutput: "Invalid PEM input: expected a PKCS7 or CMS block, found CERTIFICATE",
        recipeConfig: [{op: "Parse PKCS7 / CMS", args: ["PEM"]}],
    },
    {
        name: "Parse PKCS7 / CMS: X.509 certificate passed as Base64",
        input: CA_CERT.replace(/-----[A-Z ]+-----/g, ""),
        expectedOutput: "Invalid PKCS#7 input: expected a ContentInfo structure",
        recipeConfig: [{op: "Parse PKCS7 / CMS", args: ["Base64"]}],
    },
    {
        name: "Parse PKCS7 / CMS: content not wrapped in [0] EXPLICIT",
        // DigestedData with the a0 tag of the ContentInfo content changed to a1
        input: "306306092a864886f70d010705a1563054020100300b0609608648016503040201302006092a864886f70d010701a013041148656c6c6f2c20437962657243686566210420a8cb2be4ece324d488777bd8a2e5011551e9a807461142e769fbdbaef7d8a1d3",
        expectedOutput: "Invalid PKCS#7 input: expected [0] EXPLICIT content",
        recipeConfig: [{op: "Parse PKCS7 / CMS", args: ["DER Hex"]}],
    },
    {
        name: "Parse PKCS7 / CMS: garbage input",
        input: "This is not a PKCS#7 structure",
        expectedOutput: "Invalid PKCS#7 input: not a valid BER or DER encoded ASN.1 structure",
        recipeConfig: [{op: "Parse PKCS7 / CMS", args: ["Raw"]}],
    },
    {
        name: "Parse PKCS7 / CMS: truncated BER",
        input: STREAMED_SIGNATURE_HEX.slice(0, 200),
        expectedOutput: "Invalid PKCS#7 input: not a valid BER or DER encoded ASN.1 structure",
        recipeConfig: [{op: "Parse PKCS7 / CMS", args: ["DER Hex"]}],
    },
]);

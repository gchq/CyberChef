/**
 * ML-KEM tests.
 *
 * @author Leon Zandman [leon@wirwar.com]
 * @copyright Crown Copyright 2026
 * @license Apache-2.0
 */

import TestRegister from "../../lib/TestRegister.mjs";

const PARAMETER_SETS = ["ML-KEM-512", "ML-KEM-768", "ML-KEM-1024"];

/*
 * NIST ACVP vectors: the first one of each parameter set in ML-KEM-keyGen-FIPS203 and
 * ML-KEM-encapDecap-FIPS203 of https://github.com/usnistgov/ACVP-Server/tree/master/gen-val/json-files
 *
 * The long results are compared by their SHA-256 hash.
 */
const ACVP = {
    "ML-KEM-512": {
        // keyGen tcId 1: d || z, and the hash of ek and dk as the operation writes them
        seed: "65c47c5081a788044013aebd3f969bb255f31333e028c5ea76aeb049ba086a67f79e9f443ea5c7a8e687ab79cf36ac521f40b777bb09730508baf649506e8cec",
        keysHash: "d8eb861a3633c476b1bf5f76d6834c3904e6fb7d287ef9fbb648f2fa58f22926",
        // encapDecap tcId 1: ek, m, and the hash of c and k as the operation writes them
        publicKey: "d2d0be12b910562b1ee7b666cf460b99c83e2227289498344fbb048db848efe85d2a6b31320b55f2ba4f3534c78971b3bc53503ac6c71f9c5780b51ed8f942a4d0156544236c635da13c56d2d762b5878b7577153a5b64715c2120bc0c26ca050bca21367c2481aa6519c1068ac165fa11816af817da26b8dd70a8c7922ed52b5d802239d6e5c9e7948161cc2efbda498a367bc213957e55653b259bc967284ee923773385c6b960b2cb6cc7826e44e16b21e83629e832c027554e305ef9a57aed005510f33d821a3ce7b5afebb056e42148903c2c3158abd08882731b2c9a854b3ba4a6ff471b492023664312e7654118a3a5988b4a122c54e77b6207bca0ef715b207a46e4222c20578158897750f3bea174472a3103940557c4bba31e9b58c532a57e554ffc971f029a128bf3442e661a2db3a42ec5457a98487109aab4c411d6479328b47836f1076291c90342b489822f42d06883e9c21fbb438e211358b43e44e5acfdb38d74f602c83a2d1717864fc0101858b929c62b75db4d0e1306453b0806687e6f56beca465a432a0457706d3905258887b327b48b0fbc7ae309b14df2ac718cc2682c5e7be59fcbeb388499bac6366795ac6b4f38cd9749b294b65f2a2ab17e8327f743a8608433a9bb4c0daa470b64298d85af3da59a481cb1924c0efe67316f399293b50d9f308e7f2052a37718fb2701374c4556c57c9080be73756ffba7b36471754f22cd43b7511d88184612beff257a278c3b50c87497a27df97596a9f6c26d623979b3754303257a356e25335a6444744886108dd2b0dbb564d913bd709b7207e26bc9b8c65af253ecb98d46e183b1cc24d4069b0a450eaac424f4fa0414dbb9cc6480db5600e95c2fab3551cd50393ed609ec9529b0b545b6490a9b906de150a3dba7989b42059513286a383f3e40c9dde13fc8e6600d62cbb5139e28a801836b29a55c27233043330a9881d83c8185180e3abe1b5452e6b53d1d24affda42f7e063cd4483d43201476963ffe47b2eb009ea724ce37459bfa934f7aea0cb0e20315b648fe998bc5d68e125a5fc142ae006aa612c52342509ea35c3ce170c1a0d6446164cb94cda80a7e983bb7da5cf828aa74d99428",
        randomness: "60762b4fb5e7c5f3fa20a7d701fea5300d4f641581bf92d700016696e1c1310b",
        encapsulationHash: "d9221ed477047fa7c2c6542db0a2b28550f638d92d928387ebcaf21d13a8dbd6"
    },
    "ML-KEM-768": {
        // keyGen tcId 26: d || z, and the hash of ek and dk as the operation writes them
        seed: "662f991d44c84d2580dd89393968ec2ddd33b905195c3596ec5293cd714f78cbc843f5583d31b7593c28859da3a127764d124352b6a7cc5b87d74ffc22894e05",
        keysHash: "c47dcd1ce9794b409498673c7aa767ef1cdd44104cfaee0d0686e5d0b5fa6312",
        // encapDecap tcId 26: ek, m, and the hash of c and k as the operation writes them
        publicKey: "018a1fc1e2bd2c86099ca1558111661dfc88832419cbeb09e5353c0d210fe7b8460807938f694247b9ab59f3024108848586ad27e376fc4abca36a300463015b470e819abd6da451a00ca1a4ca85fdab1c348b0640c03f64225e475957e515c2091c4c7b7c0307662a734cc9c39a6dbf3085a7a671cbc45e4124560d4b9acef99bcbf4364fb59ef725bf7e68c41cc52ddf788ab70c08bcb8723442484bdb4ead3863a3ccc385c83d466aac1920a825c1208384059fac353516cd259cba5bb13f8052ca89c4c8cf032906442d623c3fad02112a176576dc0af3c2b0f52cb33d69178d09ceba52a641c87b21338c66f1b0f8c7a39ce46a4c33047f0a5d0f34b3857461dc073e3b4c8e73e453c8e09f9c2b283d349e304c8d1f4a73b45026b8477e217a0ba28669410b913928ccdb03aefd0c8b4ae5c8c4165e1802c334d68f53f5bfd86aa1ef432e83b8ab34157a27e78237c81ba70c8ed21827fe2849c5271f443218b112b4fec66095b74a64cba9a9c07713fcc646025787182d03589e209a5eb671833bea59f6493fa4643393e34579e88aed44c5bb77c9fd6b8f4e214227f825f8e22135530d94c19ec309509da094f9b3a9272117617132d0f16c7d78bb56145b3bd26be33ac68379a4ef81bf348bc6f4f9178c4a85411b5cebcc02de10c0db133b2b64c96154b4ce48bb77acb130f3005f90810e4a8c02ca81a9178a19d81cd3a120920088b18322962980a0c3767d49a5b29313e8c65875675774f5b34c2a2a03ac2ab11595eae43e1d2c3d5fc753da454cfbca3601aba7a130cff84a6ea82526fda8c2e267a39e054ce43167e3b7a90b6088646c786e0a3c0d4a4e0d24279ca857f0539ede0a2536acbd1fe25db105a174babb2f5b462ef05b4b61818db60d261a95737b0659c376d2589f787a1f5187cea0d44578192829ac8cb9089dd5d95e03388e86600294869a88b8583c49c3013a7a9012997aa31441409a64c611541c3e70b55d28fa83dd4b6d02ab3314724fb2b60b38f5cdb6f647ec067c80697b8bf1b7f0ab8753919d90b24966497d2e46b6952966cfbca43296ba4ed21514f991aef705a39a02efe86d1dc547622c48176716565036ff54923758218ec0872fa0643382a3fe5392cb326b47bcc13d5a16956c93330b44f4345314b5c80adc00e3427ba3a62b39e5579781591f71925c7bbe246a0aae119b1865751feb27d280bd316013002496b9f7929869b308f76cc5590a96f54bb0dac28a323831a251b2e65da3415272e91bb03453b71275beec997318b08c327248208a9d7ba3d8e94d5f31c1f4f0476dc48ad5473fb6662243d71c9939926d6783f774bd7237188b0b585b4315fa209b2e78980ff8586372cb926a0ed97a018ad1c3e0820abbb05d97e6cf7f42b160d874e27037163a629d2b1e84851cee2793720113faf8b79fa3abf232448b71cba6e931120bceaa1363fb678985a20802bc6fb5a2c846ba1c404cbe0a1b9da6c482b00a288df11d47c906aec63281b170e775bc7555a50f49c8cae3698bb372a447242ac22a836cc4519b7b53ba1ec02b583a4320f39a4ee2ac80da994e989c8c88891c22c720c2e700d8a43d859a1c302b58ba31a8c0e0abcbbbb57626cb6aea0f9898c3d99d7754bdaea7c07b21f23b899db09539e4a021",
        randomness: "e6fdbf2bfa64beeac0fc8b546bdf79004a222e0aa372258f1f403246603258de",
        encapsulationHash: "37b31393330f7572cd0275699af9b50e07a10521c6bc040cba0f4da4d710eb15"
    },
    "ML-KEM-1024": {
        // keyGen tcId 51: d || z, and the hash of ek and dk as the operation writes them
        seed: "7c8871d318c2c067887104c7e51c86d10f91ce1ebbfdc1c05584468e878d1114ef0634e59c78932b723a17fd4053a08b61ceaa9abef3b2b16e0d4babee33a2a0",
        keysHash: "fc5f616bd961e2efd6187189a21e40e20825002ed5a0c6f929ade27399b8a684",
        // encapDecap tcId 51: ek, m, and the hash of c and k as the operation writes them
        publicKey: "1f83753849743b9400284a1e7847a144706f67597d06fbca0f416841b8c2ceb19ff5928dd1b1ae9ddc6ec0fbbe5c113d612a9dc121b48185aa5e40411833426b41b75ea73114a625f7d8687059849e864cb7c07e97eb39d449823dca6cc0ec3e4f734ab7401dec2553623a3065d7c0d8211ea250aa709a4c4f574d5b04c4ed66ccd8b32b09eb17d85004aa9634e1925566bb051d83a5d7a03d71244dae4052e2d06af4c1b4b1360b17c6333bdaa9a0f198fa275c7003892e197ae5b55360c4267ff317c1792bfc910f7ef4632458b5d30c78df02c312fc35ef4257da36877c83c3a2babf52bc120f6c4a962b2902932d9e152457711bee4c700678059384353ea21463ba032a8b2491823a9591a4f3187e3ca6a9300ac7d350107854066c1b580cbbc5ef006de33057e39cae6148c99ab6588fc42b3a0c0d75e26325b72246f005d816ceee30c088292b062193c1b0ac5ae1b63de53467192dca6c34276b730862b3114495f7b74ba6916275a18461d45e56b35e4bd5253ea24e02640374947b08f6c9b7562ae141c8716bb0c4f00955e44023dbc73f98af25b34e821a04e5754070c26a0b3756cda20c5d3267e0686980208eb0507e32722b6cf064eab932b9f593134500b221484baa282dd2112ac63758d2890f040b20b64803541e5715afaf9a110b516b27eba904a024baf827e8d263d92a86b8e06dda242f17b93c10fa083a1c3e427b03424006c31a093783c8cd3875fe689c2a1cbf825a0ad4a20b45683bbf03537d49aa6004ce12c014799159e00534e980a3a4d2082090b4a0e878780a1ba1e673c9b2a89c9a7c9ee692ce8434b7cc4e4d4438d3722922a35664b812ed1ac027ea80c4d87534d14ff6cbb3419b3103453be6989e2796465a3922efe8a5a6741aef256c65a9129ce719c1f6c036737603d82945bcbb2ad2caa3a436132382b4528c60e838f215b265e3c13e67961527bfa382aceaf2112a9040dfc406fbabced2b14aa5302757e26cd1a336294a4423ac601c78c039236d58d3abf9871719c89282a2ac0e98cdc9c169c1e48b872bc2525c12f8110731493e969c706a9626bbf153b58aa57e02ba81653d8cb7c53a7327471343e963c115d78c7434cf22741b31e43295056fff996458ca3b8b00ad4b2b2f5ea02d0a3c1f77ba6fa4bb28ce0b3a6f6665ed10980df05ac953c7dc708003073dc6f49e27b15234548e78641a80379928372a09e107d8478c5b1a3f21c96a56658836656eb893793972cebd68642711bd5fa6647c7b122806959b967aef929d5ff5945eba3ed1497060360c4e4b764947079d0a4faaa19a223932d7824d5e8b0e5285c364769626f042be38a8448a8342879e1a211b178769301a6882981e459cab239b924832bb69cb1c1cd95242630f5fc079c9661ef3a329d413ac456499cb14219262171f8c873fa089673b9b92256de11714cd47902d69bf9deca6a03b64c7a2621c355be7383e510b5bdb3723ed0b706c5234dc400b8cd8c08519680359a7fa669453d23b2b8c44ba049dd5b60ae4c8794c190e95d427d44c6362f74fab5662ffda5e3c9b2d7e5b7d17822c6d720a0dea06bc541aa95bad36986373f2584b158c9dc900904a89737c2a029c86acb563325088aef9346de4b7cd467b6ecac31c4bae9a9cbce96756fd8106b648709f5acb3f7a4130e69271c432f6234aa3e08360232f36472df3a2161b04c152e4c23e853b45dc51a976841ec1b3ebc9ae5617028d015753342c9013270a85b301d83306b6c52e772c331b62206a88d98b246696a89476b2ebf2cf4f22bd7ec861cb09614f5a35a59bc8cdf833f39c73f2a346606065ba10628dd91a16ccb3e48973d9a38ae5e5309678372528c8e7500988f9bb43834d7a5415a7030b9fca8075db48926179e2664853d595298b52b7f4426fac4ef76045ef82a99599b07aeb22ecdb803da220c1e274987617a66365bb851e02810d23679f775cce26a18e9d8434e8755994040728a6559c259973831972b059f2f56dee56852e7700e56417ac905fc512c3dee2161e6bb979288d9719af3ebcca6e385f5d464b8e390f73fc5db1810a22bb5d0c42c446157c18c5ceaa63357f8024b18c3540e978125b4e3d1a9ab9223fa437887844b62361a55f3884cdf334ae13c8fbac4e0b67105ce8982fd90c4718d818083e8711907c7eac3ac8f096a93cd49ef97d26",
        randomness: "0772afc48a26f9f9509eb2a0116e272c9c1d32225e10666c259d0fe3e3b189d4",
        encapsulationHash: "da0f29cf0245b5aeeb0c652ccf2b7f6e9e45b8b12c88b40e432e4e315702407b"
    },
};

/*
 * Made with OpenSSL 4.1.1. ALG is the parameter set and SEED is the hex of the bytes 00 01 02 ... 3f:
 *
 *   openssl genpkey -algorithm $ALG -pkeyopt hexseed:$SEED -out private.pem
 *   openssl pkey -in private.pem -pubout -out public.pem
 *   openssl pkey -in private.pem -provparam ml-kem.output_formats=seed-only -out seed.pem
 *   openssl pkeyutl -encap -pubin -inkey public.pem -secret secret.bin -out ciphertext.bin
 *   openssl pkeyutl -decap -inkey private.pem -in modified.bin -secret rejected.bin
 *
 * `pemHash` is the SHA-256 hash of public.pem, an empty line and private.pem. `privateKey` is seed.pem.
 * modified.bin is ciphertext.bin with the lowest bit of the first byte flipped.
 */
const OPENSSL_SEED = Array.from({ length: 64 }, (_, i) => i.toString(16).padStart(2, "0")).join("");
const OPENSSL = {
    "ML-KEM-512": {
        pemHash: "2bc3bd3e2ac49b3d4bdc8ec3d357550bb78d798eb8eae1db528136c27d5db4bb",
        privateKey: `-----BEGIN PRIVATE KEY-----
MFQCAQAwCwYJYIZIAWUDBAQBBEKAQAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZ
GhscHR4fICEiIyQlJicoKSorLC0uLzAxMjM0NTY3ODk6Ozw9Pj8=
-----END PRIVATE KEY-----`,
        ciphertext: "85fc6b451e0bb5e3d27c4b0626f440465e5e619e70bd6a8e31d5ec4a98ef9bc7547885e46dbe9f2c3e7494576202b09c32365598015168980e58f172e64262420b1e5d21b3d67e6e21382e950fdd92bfc601f8737746d3670669a1ae1c53eff92794965888a9c35f643c197a049e247c58defe38b2515de9e307b3f3b89ff8446805610646ebb2b5060b94402b186878b0c5dacf6e33320ac89b2bc74636d2b2f3de0ae4305b2b09c632cbda1445ade249e5b827d3e365b2126581cd1f0d7210b0acf9a115822e9fb63a137f8e3cb8be9824de9643ba45d27d5c54dc75d5be491591c658bf8c51f20d94e1419f9a45e7f6cf35c73aba6a8189b407b90b27c89d64ec726371bd2ef3e7bf9593a573cbe9911b172e08f9182bbd9f3c35333e5fd08d5efe25083bbfc4e6d29587f86e274702bb14b11bc9acf933fcab191dec0f52d7b98d7a07801826c4d45781f14ace05a33cd5dab64da398869a7e46a69d2441284ce6f18c0a7e5a6aefe76dd1aa6b4022fce8ed5fd5cd52687e37626b4f72ee8ba31cc9a99be100af0660e635b5f19160fe4ad6b9e0193aaea0a57c67d1d636eb49a9160bb4cb21ec0b1602af6b4419da418dce5a4f40346751568467700089fbcce68355c46f4f6fdbb2e16b57b331fef99662e5610233a80dba38a0f47d4dae67c272f2f4f91bff9e176aeb9fbdedc68b4b8bdc66b4539494651469e638f749edd21e13b8b6a7ee9bcde796673b8c53b97fa4cbfaf35ff94d435539c44e23ffd1e4b5403a94b8e1e56800bce6dec07c369f8f2e2a3139b90b426ade29c3dbf0791a7ab57bddf71f7ad3b458924d673934d347014a9870f7a99f907a9253deb5076dd81013f2d5a342fce073af62a54a8e9ba1a458fce63d75f39656c1e41a52818d7d18f6b3f806e28e9fc5836c7e8954fc17032285ead5a3a88fb19bf5e6b180ad665097b5bd3a23af18c23dd6bc7cab6cd6d7781ba33553de521d63cabe3e4bde3480c78ec571fedf592fcabad203be5ededba5e02c6501cea8fb7d5ea2f08f094d3cc5c2215fb14b68405e835b9fb67d7c191ed4e3b2672a5320d0e606",
        secret: "e190af9cb8b8df5223b21bbf326bb99fca66f8602934e7546fdd93e690e3b77b",
        rejectedSecret: "20a71905eccee1219d18a53a8ff51b31cc4ec6ceffe89f19e122b1af7921aecb"
    },
    "ML-KEM-768": {
        pemHash: "621ebac953b87bc08f2cdc8813d96dd50d953465cdceedc594d38e19c2ff9f5d",
        privateKey: `-----BEGIN PRIVATE KEY-----
MFQCAQAwCwYJYIZIAWUDBAQCBEKAQAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZ
GhscHR4fICEiIyQlJicoKSorLC0uLzAxMjM0NTY3ODk6Ozw9Pj8=
-----END PRIVATE KEY-----`,
        ciphertext: "04eb128a60c3e01b5f04a0ba96391219dbbe0461e496c4b6e5b30f3f68bbdb1b2f936e04f725cd4d7b9e6f2187dfe2f9cd18690d70ce577ce88db867b0d1f9ff70fa647c36ad2237950c043ac9b2d69f485222c6c7073c90a96dfa1cf42fc4773278654fecb8ced83f80a78745b4fc7c56dcab421e1fa464add992015865de5f7934d6299e04601e7d490997abef01f4921aa4c673b256fd5025ad77052364f520aaf7b15f2af1ab1c0bc0f6d791e6b9a229eb86ccd384bfaa3b3ce9c9ea6161a66443e0beafdb3680f1e75d5059ad775580acb497d17ca3385faa05936d0e08a73f1a92ee6f32282efb11b852b8a33fd337f6565ab736d0653a8726dc13695e20040c9d091cdf0eebaa486bb4f0d686e37db7d568e062bcd60b64bfb1eb6233d3b0e57a4cd9cb1ea48f7c15c5b0969de51290285ccee70859752cc62347e5ed1098ffde42a010dedce9b5bdee4dba2e891bea65f52d44375f90a9d21e4d5eea0b4b06545256ba12a77649e4c520cddaf94d9372dddb580da77373eac3ec62b515b6393d6b9571c1ec7ff032e845ff9a86670275ed9ba3f7390e043aff423d99099f17708af087e91529c991f3d0228091dd4c042c68d4a49f5af3a051577bad5e063f746dbf4138b6d0d6a496d6acb902eb165838d74eaa63c6bb8ae417197c22b97a66b81b1deb25680a22267e2e91a188dc8096d022b7c47564ae2b777cfdef46c530bafc20071e2bfe793c9876a1ca1540306c7c4e9e3fe42573e6c7f978708fbb51fb54b556cc5be593a471a04bc7f36b692865b41b4f0ccedb83de33f2435f8b36a4807b68a25f05d2b44f217db6f633d1c7f8802122aadab20b3930f6799d28b20c32a80488ca7d2f94132825d03d4644d61910f0f30186e256b443c1bd1cd9644dbd2eb8dd5c39e5952d29cd3e16d87d4b304ea8793cb4ad86f9cb1b6b7522649a2209f62195e9806d468dcff4763e8afce2cbd615ddb8cb63429e8d30ce57cdf95048b20986e1f71d35b5f0a977f0b6e7c9022e7550eb2a39ac0ee7ba00cc951f1e2664b5d62eff44826d3db1f90fb6c7ad4ac778325e96f514901419ff0ff0fe6ed592512dbf56ebea336212f10c8b8ed172edd4c8bc01afb53e4772d3da1712f226ee4c5670a7c3be3d991ff3f9e55492dec20da6fbee73c6f122d7038eda3e41beb23470994c4ee35abce3f158a161d6e66e6936f5a92a6a9846552d1ca5d829d0d99538419a6eca177c4be0af483e653b02e58b5aa937e7150dd2aefddd8aff1d51fd3f926afa5755dd3ef25d8f5126272abbb59a8e7fe60a7e32294bbb36cef3e83a0c9218ea26e9d0a620df910519c019e18020ecee2fb775e71283849c538c7f332d11bba8e97a3a0f574a9cc342d4eac49d0618d7076413a1ec22906c4531708f48c83150a69da317102095b22e99dedb562834bc5b413c3d5e01cceea8e6f7dfa61ba7ac7bd6ddd43cfbdf74e6f23861f785416339c356f0fbeac75eeefacf572e4b5885bb21554481c20c776cb9cc5a60af5e2e5486f0",
        secret: "eeb17a06bb69fb30b5a8a5a753062f692b90e29370892f62f3ce5cd40a8eed5d",
        rejectedSecret: "62629a2fd1b0bef5851b71a4adf028d908bb11464f06e0e2bb1b42800e43955a"
    },
    "ML-KEM-1024": {
        pemHash: "daec72d80e754babae371957c0dfdaa245cc42e1eaa25d9946fc1ad716608043",
        privateKey: `-----BEGIN PRIVATE KEY-----
MFQCAQAwCwYJYIZIAWUDBAQDBEKAQAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZ
GhscHR4fICEiIyQlJicoKSorLC0uLzAxMjM0NTY3ODk6Ozw9Pj8=
-----END PRIVATE KEY-----`,
        ciphertext: "587fec079c1f2f43ce649558ca45cba2cc6a7d50fad89e5ce1ce02bf29f4ca0844f33a0529681fa9f5567d5ba9a78d231cb14d0ca964e1c8aadfebf63cb857410bd2a3661c5231174f3691e83b0440a1d9fcf8f7ea7c65b597e43fda4a1fdbc93ddda76edc043cacd0101dd81867dba753df4c60bd98ca141b7d027a8bac97c9f9e2f259746c57b6a9be65940b4f234941067446b60a401bea2633c7cf3f9ae9b30375e4337d537047c4f7c26f4d5770abe317b2d574bf2798df08e2c025cd156550450ed85eb9341d3bc097d8402ce46ab8eda0a5559471e9fc7bd8eb8a059965725ef4d2b136a121f5ec2cb72dc32f6bd529228b24fa7199fed93791763c9afcad2c1812f8b06a52f90f7cc69090fb72910c0be42c1e4d9e96fce1a224c57bdff81c7a158a9c4ce0806b87550ec114325312def125d1db48e2dcaa2039b6015f45eef59dccace3d54319a492514d46e6bc6becf631a14929ebace3b680a640aada18cc5e0223abdf9cc670a34a8f7234eb1cba3fe0ba935d84cf1af1dc9e913574f41c3ee25091f50b40943ba4e212eb4f46bd31ddc373c78e6d7b4ca0fb4f6252c5b2c9872810e108faf509e6dd56bdc039268de130cf973d95f63c9abf6c8708f427abc8054b60595ca558c20696855fcfbdcef9079234105a530294bd19c1d035e5b3ce014b804c10fab1b88c4505b0596eff0f1cd144574e0ab7e9268d8524d9d8f7ba837f77704f0ea7921d799046e2dc4c1f1e76fd6b8be913c7eb5c29a28667a2571d286f21520eb4219274d3bb0cf5d33ea38bd9efd9b268947bef4dfff3a4f226de1dc30d56f14d8971cd0d44f4961263d87be64aa6bab4481d28ff7bde18f4f25d871453227ac58332c266790b54e395f43cc01fc85295e439ca75669faeabf99202413c68f955fd7d144dadb6f74763a8dc1f6dd612edd1f01495d2e699208b8e4514201ff5a58d18ccebd8876ea8cd7ac3a23f44498a68ef483ba8858bad43a3d526282ee47993481667ba1e724ee7a90ee1cccff8f4c3db42b511c7e3f228861d99d1e5f57e90a49ea52dd28c738635aa23ca05d58c3b1862495d6d2d48098b05ac41f5ed2d2dd1fffbbca74df9954c9fc3af74aa4e31115149ab8ac13ad34c4529bd53847ece957bc596ea8fa97c5a6e9b01af98e8e381c3fc87744e6f1cefe8a4ad769e090e58211a4fe2625cbd3243a95e618aebfcf1c2a320de9cca17822641604176b667c3eb6ac3bc0df86a46fd6ccdb70a010bc410bcd62040e901490ed3c04e26ab978e73d865677c95a372cc6d9d7f59e44fab09e801f1a9925fc2f32b2b602eadffadffad8f09986536ad465a5af7d396cbf4e36e0e3d037527074b9438cac038353e96104b2cf29220875622b48fb359fa5ce27726e7c5d7ff76e5b150513acc84c1f2a02e5d340151821e4a1f4200feca6abfafe581d29926825e91ffff50db69fe8f4aeeb7e704b66c4d21c8f13706614e818e9debb02ec31cdc19faadee6e128e366b626ece1d5698c9a5466a65d2bd224a1e18a4b90107dca47cf6ea4bdad02cbf057fd433fcc9bae214c3181383eaa79b20bf657d01f400bc4afe30477f8c0ea11c5941872267c3ddaeab100426c7f84238ab23f0ea618eab0198ed6dcc48bf27bd4098bccd550d96b907c75fdd84e324468cd79bea59a4943b6aedeeac03c4a747b10e578c4b9ac1f731df00b0180f9a8ed98ae302aebb7f7d934e3a31c848aa29478a7c4ce772f16a5a91144e70100e4196bfd1fa2f2cad8bbeb0959fa3094b771b424cdb169b302ef52934ed13d0e90bcee464da10a6572adeb8561d2c0d2a6c4325244128d617fff5bddd381ea20fd27c192399389117f5540bc1cbee3922260153522144a293eb23e29f85da7c826c6b84d50471ac9515360c4b2adff3b0ab4d1d9503c36555fc97779db671a55b80dcd855138bff08e5d2f34e49f8b1b8c4175eaaf937a1126c18ff0559d98b7be07727ec6dd2ab23e941468349362846ef33cbacd86fe6dcd5a15c8240d66e3b41748646ce6f6965de20fe0a4c1b1a9f48d93e80ec9b9690911ec7b23ed12c5f31e876e21a27d531e0558ef52fb84712e86425431b4c3fc59f416fde797f24d9ece445e5cd099303769fa51759774e46df0144ef761d66f5e43939f6cd07aed8b6b0add76f05198c052830fc29f5557f436715c05928123ed80f910f1e907bb6",
        secret: "1377ee41db4c032e734c9f8e9904ebe8ee1430a5b64eebc26f0863196621d600",
        rejectedSecret: "d32e40b0d681b446b509e4bddc2f8e8c5971136c8519bd066ff0ca610ca80a69"
    },
};

const RSA_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDR4gS9+79X1sdM9HZEK+ZO5YYB
kzfyKYsJelgA0+2kXKC0iW8oO/FqTixVviK4z+7IreH+O2hTVwDkYNgLBZpD/PEj
ZYIH+25CsKAV9GiF0tv2gIR5mG0aEsVQiJJ0dgdZzEjG8jIkhwDdi0R9kr26MC87
XAyTRQ2MMp4cXhCXTwIDAQAB
-----END PUBLIC KEY-----`;

const ML_DSA_PRIVATE_KEY = `-----BEGIN PRIVATE KEY-----
MDQCAQAwCwYJYIZIAWUDBAMRBCKAIAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZ
GhscHR4f
-----END PRIVATE KEY-----`;

const SHA256 = { op: "SHA2", args: ["256", 64, 160] };

/**
 * Flips the lowest bit of the first byte of a hex string.
 *
 * @param {string} hex
 * @returns {string}
 */
function modify(hex) {
    return (parseInt(hex.slice(0, 2), 16) ^ 1).toString(16).padStart(2, "0") + hex.slice(2);
}

/**
 * Makes a test for an error, which is the output of the recipe.
 *
 * @param {string} op
 * @param {string} name
 * @param {string} input
 * @param {string[]} args
 * @param {string} expectedOutput
 * @returns {Object}
 */
function errorTest(op, name, input, args, expectedOutput) {
    return {
        name: `${op}: ${name}`,
        input,
        expectedOutput,
        recipeConfig: [{ op, args }]
    };
}

const generateError = (name, args, error) => errorTest("Generate ML-KEM Key Pair", name, "", args, error);
const encapsulateError = (name, input, args, error) => errorTest("ML-KEM Encapsulate", name, input, args, error);
const decapsulateError = (name, input, args, error) => errorTest("ML-KEM Decapsulate", name, input, args, error);

/**
 * Makes a test that generates a random key pair, encapsulates with the public key, decapsulates with
 * the private key and compares both shared secrets.
 *
 * @param {string} parameterSet
 * @param {string} format
 * @returns {Object}
 */
function roundTripTest(parameterSet, format) {
    const isHex = format === "Hex";
    return {
        name: `ML-KEM round trip: ${parameterSet}, ${format}`,
        input: "",
        expectedOutput: "Same secret",
        recipeConfig: [
            { op: "Generate ML-KEM Key Pair", args: [parameterSet, format, ""] },
            // $R0: the private key. In PEM format: the whole output, which starts with the public key.
            { op: "Register", args: [isHex ? "Private key: (.*)" : "([\\s\\S]*)", false, false, false] },
            ...(isHex ? [
                { op: "Regular expression", args: ["User defined", "(?<=Public key: ).*", false, false, false, false, false, false, "List matches"] }
            ] : []),
            { op: "ML-KEM Encapsulate", args: [""] },
            // $R1: the shared secret
            { op: "Register", args: ["Shared secret: (.{64})$", false, false, false] },
            { op: "Regular expression", args: ["User defined", "(?<=Ciphertext: ).*", false, false, false, false, false, false, "List matches"] },
            { op: "ML-KEM Decapsulate", args: ["$R0"] },
            { op: "Find / Replace", args: [{ option: "Simple string", string: "$R1" }, "Same secret", true, false, false, false] }
        ]
    };
}

TestRegister.addTests([
    // ===== Known answers =====
    ...PARAMETER_SETS.flatMap(parameterSet => {
        const acvp = ACVP[parameterSet],
            openssl = OPENSSL[parameterSet];
        return [
            {
                name: `Generate ML-KEM Key Pair: ${parameterSet}, ACVP vector`,
                input: "",
                expectedOutput: acvp.keysHash,
                recipeConfig: [{ op: "Generate ML-KEM Key Pair", args: [parameterSet, "Hex", acvp.seed] }, SHA256]
            },
            {
                name: `Generate ML-KEM Key Pair: ${parameterSet}, same PEM as OpenSSL`,
                input: "This input is ignored",
                expectedOutput: openssl.pemHash,
                recipeConfig: [{ op: "Generate ML-KEM Key Pair", args: [parameterSet, "PEM", OPENSSL_SEED] }, SHA256]
            },
            {
                name: `ML-KEM Encapsulate: ${parameterSet}, ACVP vector`,
                input: acvp.publicKey,
                expectedOutput: acvp.encapsulationHash,
                recipeConfig: [{ op: "ML-KEM Encapsulate", args: [acvp.randomness] }, SHA256]
            },
            {
                name: `ML-KEM Decapsulate: ${parameterSet}, OpenSSL ciphertext`,
                input: openssl.ciphertext,
                expectedOutput: openssl.secret,
                recipeConfig: [{ op: "ML-KEM Decapsulate", args: [openssl.privateKey] }]
            },
            {
                name: `ML-KEM Decapsulate: ${parameterSet}, modified ciphertext gives the secret of OpenSSL`,
                input: modify(openssl.ciphertext),
                expectedOutput: openssl.rejectedSecret,
                recipeConfig: [{ op: "ML-KEM Decapsulate", args: [openssl.privateKey] }]
            },
            roundTripTest(parameterSet, "PEM"),
            roundTripTest(parameterSet, "Hex"),
        ];
    }),
    {
        name: "ML-KEM Decapsulate: ciphertext in uppercase with colons and line breaks",
        input: OPENSSL["ML-KEM-512"].ciphertext.toUpperCase().match(/.{2}/g).join(":").replace(/(.{48})/g, "$1\n"),
        expectedOutput: OPENSSL["ML-KEM-512"].secret,
        recipeConfig: [{ op: "ML-KEM Decapsulate", args: [OPENSSL["ML-KEM-512"].privateKey] }]
    },

    // ===== Invalid input: Generate ML-KEM Key Pair =====
    generateError("unknown parameter set", ["ML-KEM-256", "PEM", ""],
        "Parameter set must be one of the following: ML-KEM-512, ML-KEM-768, ML-KEM-1024."),
    generateError("seed is not hex", ["ML-KEM-768", "PEM", "seed"],
        "Seed is not valid hex."),
    generateError("seed with an odd number of digits", ["ML-KEM-768", "PEM", OPENSSL_SEED.slice(1)],
        "Seed is not valid hex: odd number of digits."),
    generateError("seed too short", ["ML-KEM-768", "PEM", OPENSSL_SEED.slice(2)],
        "Invalid ML-KEM-768 seed: expected 64 bytes, got 63."),
    generateError("seed too long", ["ML-KEM-1024", "Hex", OPENSSL_SEED + "40"],
        "Invalid ML-KEM-1024 seed: expected 64 bytes, got 65."),
    generateError("seed over the maximum length of the argument", ["ML-KEM-768", "PEM", "00".repeat(129)],
        "Seed length cannot exceed 256."),

    // ===== Invalid input: ML-KEM Encapsulate =====
    encapsulateError("empty input", "", [""],
        "Please enter a public key."),
    encapsulateError("input is not a key", "hello", [""],
        "Public key is not valid hex."),
    encapsulateError("bad PEM", "-----BEGIN PUBLIC KEY-----\nAAA\n-----END PUBLIC KEY-----", [""],
        "The PEM block is not valid Base64."),
    encapsulateError("RSA key", RSA_PUBLIC_KEY, [""],
        "Provided key is not an ML-KEM key (algorithm OID 1.2.840.113549.1.1.1)."),
    encapsulateError("ML-DSA key", "00".repeat(1312), [""],
        "Provided key is an ML-DSA-44 key, not an ML-KEM key."),
    encapsulateError("private key", OPENSSL["ML-KEM-512"].privateKey, [""],
        "Provided key is a private key, but a public key is required."),
    encapsulateError("key of the wrong length", ACVP["ML-KEM-512"].publicKey.slice(2), [""],
        "Invalid ML-KEM public key length: 799 bytes. Expected one of: 800, 1184, 1568."),
    encapsulateError("key with a coefficient out of range", "ff".repeat(800), [""],
        "Invalid ML-KEM-512 public key: a coefficient is out of range."),
    encapsulateError("randomness is not hex", ACVP["ML-KEM-512"].publicKey, ["random"],
        "Randomness is not valid hex."),
    encapsulateError("randomness of the wrong length", ACVP["ML-KEM-512"].publicKey, ["00".repeat(31)],
        "Invalid ML-KEM-512 randomness: expected 32 bytes, got 31."),
    encapsulateError("input over the maximum length", "00".repeat(16385), [""],
        "Public key is too long: expected at most 32768 characters, got 32770."),
    encapsulateError("randomness over the maximum length of the argument", ACVP["ML-KEM-512"].publicKey, ["00".repeat(129)],
        "Randomness length cannot exceed 256."),

    // ===== Invalid input: ML-KEM Decapsulate =====
    decapsulateError("no private key", OPENSSL["ML-KEM-512"].ciphertext, [""],
        "Private key cannot be empty."),
    decapsulateError("blank private key", OPENSSL["ML-KEM-512"].ciphertext, [" \n"],
        "Please enter a private key."),
    decapsulateError("public key", OPENSSL["ML-KEM-512"].ciphertext, [ACVP["ML-KEM-512"].publicKey],
        "Provided key is a public key, but a private key is required."),
    decapsulateError("ML-DSA key", OPENSSL["ML-KEM-512"].ciphertext, [ML_DSA_PRIVATE_KEY],
        "Provided key is an ML-DSA-44 key, not an ML-KEM key."),
    decapsulateError("raw seed", OPENSSL["ML-KEM-512"].ciphertext, [OPENSSL_SEED],
        "Provided key is a seed, which does not identify the ML-KEM parameter set. Use a PEM key or the expanded private key."),
    decapsulateError("corrupt private key", OPENSSL["ML-KEM-512"].ciphertext, ["00".repeat(1632)],
        "Invalid ML-KEM-512 private key: the key is corrupt."),
    decapsulateError("private key over the maximum length of the argument", OPENSSL["ML-KEM-512"].ciphertext, ["00".repeat(16385)],
        "Private key length cannot exceed 32768."),
    decapsulateError("ciphertext over the maximum length", "00".repeat(16385), [OPENSSL["ML-KEM-512"].privateKey],
        "Ciphertext is too long: expected at most 32768 characters, got 32770."),
    decapsulateError("empty ciphertext", "", [OPENSSL["ML-KEM-512"].privateKey],
        "Ciphertext is empty."),
    decapsulateError("ciphertext is not hex", "hello", [OPENSSL["ML-KEM-512"].privateKey],
        "Ciphertext is not valid hex."),
    decapsulateError("truncated ciphertext", OPENSSL["ML-KEM-512"].ciphertext.slice(2), [OPENSSL["ML-KEM-512"].privateKey],
        "Invalid ML-KEM-512 ciphertext: expected 768 bytes, got 767."),
    decapsulateError("ciphertext of another parameter set", OPENSSL["ML-KEM-512"].ciphertext, [OPENSSL["ML-KEM-768"].privateKey],
        "Invalid ML-KEM-768 ciphertext: expected 1088 bytes, got 768."),
]);

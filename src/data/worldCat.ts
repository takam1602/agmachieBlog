import type { LinkType, World, WorldLink, WorldNode } from './worldTypes'

/*
 * Cat 農業機械の関係データ。
 * - サイト内の記事かカタログに書かれていることだけを載せ、線ごとに根拠 (evidence) を付ける。
 * - 記事で「おそらく」などとしている関係は estimated: true（破線）にする。
 */

const tractor = { label: 'Caterpillar のトラクタ', href: '/docs/ag/cat/tractor/' }
const serial = { label: 'シリアルナンバー早見表', href: '/docs/ag/cat/' }
const handbook = { label: 'Performance Handbook 32', href: '/docs/ag/cat/performance32/' }
const grainews = { label: 'ゴムベルト式トラクター誕生の経緯', href: '/docs/ag/cat/grainews_2014/' }
const harvester = { label: 'Cat のコンバイン', href: '/docs/ag/cat/harvester/' }
const tillage = { label: 'Cat の Tillage', href: '/docs/ag/cat/tillege/' }
const mt2002 = { label: '2002年4月の製品ページ', href: '/docs/ag/cat/20020403_MT78/' }
const rowcrop2001 = { label: '2001年8月の製品ページ', href: '/docs/ag/cat/200108_ch354555/' }
const agco2002 = { label: '2002年9月の AGCO 発表', href: '/docs/ag/cat/20020923_agco/' }
const japan = { label: '日本の Challenger', href: '/docs/ag/cat/challengerJP/' }
const terra = { label: '116CS の映像資料', href: '/docs/ag/claas/116cs/' }
const claasPage = { label: 'CLAAS の記事', href: '/docs/ag/claas/' }
const tele = { label: 'CLAAS テレハンドラーの変遷', href: '/docs/ag/claas/tele/' }
const catalog = (id: string, label: string) => ({ label, href: '/catalogs?item=' + id })

const nodes: WorldNode[] = [
  // 企業
  { id: 'cat', type: 'company', name: 'Caterpillar', desc: '1987年に Challenger 65 を発表して農業機械に再参入し、2002年に農業用トラクタを AGCO へ譲渡した。', href: '/docs/ag/cat/',
    catalogs: ['4a982749ed54482fa8ab867adf0f53a8', '90bc8ddf33384bf89f532ffce2b07606', '304a8fd43ab8424fa88f79038afa81f7', 'dd8609f148b747cabf238ff4d30fa457'] },
  { id: 'claas', type: 'company', name: 'CLAAS', desc: 'Cat とゴムクローラ技術やコンバインで提携したドイツのメーカー。', href: '/docs/ag/claas/' },
  { id: 'agco', type: 'company', name: 'AGCO', desc: '2002年に Challenger の設計・組立・販売を引き継いだ。', year: 2001, href: '/docs/ag/cat/20020923_agco/' },
  { id: 'nh', type: 'company', name: 'New Holland (Versatile)', desc: 'Winnipeg の Versatile 工場で Challenger 35・45・55 を受託組立した。', year: 1994, href: tractor.href },
  { id: 'krause', type: 'company', name: 'Krause', desc: 'カンザス州 Hutchinson の作業機メーカー。Cat ブランドの TL シリーズを製造した。', year: 2000, href: tillage.href },
  // ブランド
  { id: 'challenger', type: 'brand', name: 'Challenger', desc: 'Cat のゴムクローラトラクタのブランド。2002年からは AGCO が展開した。', year: 1987, href: tractor.href },
  { id: 'lexion', type: 'brand', name: 'LEXION', desc: 'CLAAS のコンバイン。北米では Cat の黄色と黒で販売された。', year: 1997, href: harvester.href,
    catalogs: ['15121cb492594840accea3741986fbe5', 'debf96abcf4a414ca6c6941063d8b8dd', '51f093eda36d45eebc666b3bc444e69c'] },
  { id: 'fendt', type: 'brand', name: 'Fendt', desc: 'AGCO のブランド。Challenger のクローラトラクタは Fendt に統合されたとみられる。', year: 2001, href: tractor.href },
  // 試作・SA
  { id: 'd6dsa', type: 'machine', name: 'D6D SA', desc: '農業向け (Special Application) の鉄クローラトラクタ。', href: tractor.href, catalogs: ['bfd93fad4dc34613972710e66e9de905'] },
  { id: 'd4bat', type: 'machine', name: '赤い D4 BAT（試作）', desc: 'D4SA にゴムベルトを付けた試作機。BAT は Belted Ag Tractor の略で、1980年に完成した。', year: 1980, href: grainews.href },
  { id: 'ag6', type: 'machine', name: 'AG6', desc: 'D6D SA を基にした特注仕様。初代 Challenger の外観要素を取り入れた鉄クローラ機。', year: 1986, href: tractor.href, catalogs: ['84c284213e2e43e9995c148170cc1c31'] },
  { id: 'ag4', type: 'machine', name: 'AG4', desc: 'AG6 の小型版。', year: 1986, href: tractor.href },
  // 大型 Challenger
  { id: 'ch65', type: 'machine', name: 'Challenger 65', desc: '市場初のゴムクローラトラクタ。', year: 1987, href: tractor.href,
    catalogs: ['b45fd456f22a4da08e947c31295fd9e3', '8a21e4c9a7554cc2929180afa202554a', '58d824c0eba94c9faf6ea5aef1f49013', '5cfb65888d3a4fd48a87c9885007a484'] },
  { id: 'ch65b', type: 'machine', name: 'Challenger 65B', desc: '65 の改良型。', year: 1990, href: serial.href, catalogs: ['4f5b7b5f83c544bc831ae2684799d8a8'] },
  { id: 'ch65c', type: 'machine', name: 'Challenger 65C', desc: 'C シリーズ。', year: 1993, href: serial.href, catalogs: ['f8139b36bb094ecb9f68bd15a6983b2d', '198a116a47ac4f46aba731024aa8589a'] },
  { id: 'ch65d', type: 'machine', name: 'Challenger 65D', desc: 'D シリーズ。', year: 1994, href: serial.href, catalogs: ['c5354301f3a649c9b2bd5000aa8fa510', '64f3df5b5c2c49ebb4f0590c01d7c479'] },
  { id: 'ch65e', type: 'machine', name: 'Challenger 65E', desc: 'E シリーズ。初代 65 から数えて5世代目。', year: 1997, href: handbook.href, catalogs: ['97eecf650e5a41f99850132066c53567', '5d7b48a094414625bb9d7c85c31d0bc5', 'fd5575ea03024013b31904f5c7ea372c'] },
  { id: 'ch70c', type: 'machine', name: 'Challenger 70C', desc: 'C シリーズ。', year: 1993, href: serial.href, catalogs: ['f8139b36bb094ecb9f68bd15a6983b2d'] },
  { id: 'ch75', type: 'machine', name: 'Challenger 75', desc: '65 を強化した大型版。', year: 1991, href: tractor.href, catalogs: ['8eeea6423bb84c458f6514bdc4014cb0', '5049774c8cef4271bf915c17aa21efbe'] },
  { id: 'ch75c', type: 'machine', name: 'Challenger 75C', desc: 'C シリーズ。', year: 1993, href: serial.href, catalogs: ['6992587a36cb42baa3cd86fb1710f567'] },
  { id: 'ch75d', type: 'machine', name: 'Challenger 75D', desc: 'D シリーズ。', year: 1996, href: serial.href, catalogs: ['64f3df5b5c2c49ebb4f0590c01d7c479'] },
  { id: 'ch75e', type: 'machine', name: 'Challenger 75E', desc: 'E シリーズ。', year: 1997, href: handbook.href, catalogs: ['5d7b48a094414625bb9d7c85c31d0bc5', '8a1eaadc30394809b28c7cdfafc4b122'] },
  { id: 'ch85c', type: 'machine', name: 'Challenger 85C', desc: 'C シリーズ。', year: 1993, href: serial.href, catalogs: ['f1e0c8345b1246c9b7426394f9b845db', '6992587a36cb42baa3cd86fb1710f567'] },
  { id: 'ch85d', type: 'machine', name: 'Challenger 85D', desc: 'D シリーズ。', year: 1996, href: serial.href, catalogs: ['64f3df5b5c2c49ebb4f0590c01d7c479'] },
  { id: 'ch85e', type: 'machine', name: 'Challenger 85E', desc: 'E シリーズ。', year: 1997, href: handbook.href, catalogs: ['dcc8d64530944de1a72d1476bab38398', '1daaab34d5874454b8ab3521300f985a'] },
  { id: 'ch95e', type: 'machine', name: 'Challenger 95E', desc: 'E シリーズの最上位機。', year: 1997, href: handbook.href, catalogs: ['5d7b48a094414625bb9d7c85c31d0bc5', '1daaab34d5874454b8ab3521300f985a'] },
  // Row-Crop
  { id: 'ch35', type: 'machine', name: 'Challenger 35', desc: '畝間作業向け (Row-Crop) の Challenger。1999年に組立が Winnipeg から DeKalb へ移った。', year: 1994, href: tractor.href, catalogs: ['63e1b66b95d5439d9d3044fdbc4b0d56', '80864b3dd1404f94afd5afd1babb007e', '85702234e6bb47a7b19f51d57f4b3dec'] },
  { id: 'ch45', type: 'machine', name: 'Challenger 45', desc: '畝間作業向け (Row-Crop) の Challenger。', year: 1994, href: tractor.href, catalogs: ['df29b993c6a44f3eacab415b6020408a', 'ac0664f558254a90b5843825cb9304e5', '807ed3c61b944a43bbb5550f0d71ef7f'] },
  { id: 'ch55', type: 'machine', name: 'Challenger 55', desc: '畝間作業向け (Row-Crop) の最上位機。', year: 1995, href: tractor.href, catalogs: ['b6c3b31d9929416da98e6dfb10055f06', '2a922d4b898645d28d88821e5e3e1815'] },
  { id: 'genesis', type: 'machine', name: 'New Holland 70 シリーズ', desc: 'Genesis トラクタ。Row-Crop Challenger と主要部品を共有する。', year: 1994, href: tractor.href },
  // MT
  { id: 'mt700', type: 'machine', name: 'Challenger MT700', desc: 'MT735・745・755・765。発表直後に事業ごと AGCO へ移ることが決まった。', year: 2001, href: mt2002.href },
  { id: 'mt800', type: 'machine', name: 'Challenger MT800', desc: 'MT835・845・855・865。', year: 2002, href: mt2002.href },
  // コンバイン
  { id: 'cs116', type: 'machine', name: '116 CS Terra Trac', desc: 'CLAAS Commandor にゴムクローラを付けた機体。', href: terra.href },
  { id: 'cs228', type: 'machine', name: '228 CS Track', desc: 'Commandor に Cat の Mobil-trac を装着したコンバイン。', href: claasPage.href, catalogs: ['dc09469ff3c8475c9c3ab61c015864ef'] },
  { id: 'lx450', type: 'machine', name: 'LEXION 450', desc: 'ストローウォーカー5本のコンバイン。', year: 1998, href: handbook.href, catalogs: ['15121cb492594840accea3741986fbe5'] },
  { id: 'lx460', type: 'machine', name: 'LEXION 460', desc: 'ストローウォーカー6本のコンバイン。', year: 1998, href: handbook.href, catalogs: ['74b8c1e2266c454abefc4e2c73623a1e'] },
  { id: 'lx465', type: 'machine', name: 'LEXION 465', desc: '460 クラスのクローラ仕様。', year: 1998, href: handbook.href, catalogs: ['79d6de7da96c45f381293365ef88f744'] },
  { id: 'lx470', type: 'machine', name: 'LEXION 470', desc: '2ローター分離のコンバイン。', year: 2000, href: handbook.href },
  { id: 'lx480', type: 'machine', name: 'LEXION 480', desc: '2ローター分離の大型機。', year: 1998, href: handbook.href, catalogs: ['74b8c1e2266c454abefc4e2c73623a1e'] },
  { id: 'lx485', type: 'machine', name: 'LEXION 485', desc: '480 クラスのクローラ仕様。', year: 1998, href: handbook.href, catalogs: ['79d6de7da96c45f381293365ef88f744', '24f8fd077c734d97809e4200d1f63c82'] },
  { id: 'lxr', type: 'machine', name: 'LEXION R シリーズ', desc: '470R・475R・480R・485R。', year: 2001, href: serial.href, catalogs: ['333fb909b3414957a779d9081b534921', '340430ce75a34672ab967cc40ff11753'] },
  // 運搬・耕うん・テレハンドラー
  { id: 'vfs50', type: 'machine', name: 'VFS 50', desc: '積載 25 ton 級のクローラトレーラー。', year: 1992, href: handbook.href, catalogs: ['c4fc5bb0d58d4384a16e9e60fadfa443', 'b4818a46e4744226bf1bf9398906a5f3'] },
  { id: 'vfs70', type: 'machine', name: 'VFS 70', desc: '積載 35 ton 級のクローラトレーラー。', year: 1994, href: handbook.href, catalogs: ['1a51853585d549f6aaeb0422bc746670'] },
  { id: 'tl2', type: 'machine', name: 'TL2 In-line Ripper', desc: 'クローラトラクタ向けの心土破砕機。', year: 2001, href: tillage.href, catalogs: ['f62eec68a7ce4b66ae0a88b782d65469'] },
  { id: 'tl3', type: 'machine', name: 'TL3 Disc Ripper', desc: 'ディスクとシャンクを組み合わせた作業機。', year: 2001, href: tillage.href, catalogs: ['8f19b349dcec4e1eafdc5b93d4415ae2'] },
  { id: 'tl4', type: 'machine', name: 'TL4 Multi Finisher', desc: '仕上げ用の作業機。', year: 2001, href: tillage.href, catalogs: ['960253bd45494c62bed7a77d7a042044'] },
  { id: 'tl5', type: 'machine', name: 'TL5 Field Cultivator', desc: 'まだカタログが見つかっていない。', year: 2001, href: tillage.href },
  { id: 'targo', type: 'machine', name: 'CLAAS TARGO', desc: 'Cat が英国での生産を担ったテレハンドラー。', year: 2000, href: tele.href },
  // 技術
  { id: 'mts', type: 'tech', name: 'Mobil-trac System', desc: 'Cat のゴムクローラ走行装置。', year: 1987, href: tractor.href },
  { id: 'terra', type: 'tech', name: 'Terra Trac', desc: 'CLAAS が Caterpillar と共同で開発したクローラ走行装置。', href: terra.href },
  { id: 'steer', type: 'tech', name: '差動操向', desc: '旋回中も左右両方の履帯に動力を伝え続ける操向方式。', year: 1980, href: grainews.href },
  // エンジン
  { id: 'e3306', type: 'engine', name: 'Cat 3306', desc: '初期の Challenger を支えた6気筒エンジン。', href: serial.href },
  { id: 'e3176', type: 'engine', name: 'Cat 3176 / 3176C', desc: '10.3 L。トラクタとコンバインの両方に載った。', year: 1991, href: handbook.href },
  { id: 'e3196', type: 'engine', name: 'Cat 3196', desc: '12 L。85D・85E・95E に搭載。', year: 1996, href: handbook.href },
  { id: 'e3116', type: 'engine', name: 'Cat 3116', desc: 'Challenger 35・45 に搭載。', year: 1994, href: serial.href },
  { id: 'e3126', type: 'engine', name: 'Cat 3126', desc: '7.2 L。Challenger 55 と LEXION に搭載。', year: 1995, href: handbook.href },
  { id: 'c9', type: 'engine', name: 'Cat C-9', desc: '8.8 L。MT700 と LEXION に搭載。', year: 2001, href: handbook.href },
  { id: 'c12', type: 'engine', name: 'Cat C-12', desc: 'LEXION 480R・485R などに搭載。', year: 2001, href: serial.href },
  { id: 'c16', type: 'engine', name: 'Cat C16', desc: '最上位機 MT865 に搭載。', year: 2002, href: mt2002.href },
  // 工場
  { id: 'davenport', type: 'factory', name: 'Davenport 工場', desc: 'アイオワ州。1987年に閉鎖が発表された。', href: tractor.href },
  { id: 'aurora', type: 'factory', name: 'Aurora 工場', desc: 'イリノイ州。65 と 75 を組み立てた。', year: 1987, href: tractor.href },
  { id: 'dekalb', type: 'factory', name: 'DeKalb 工場', desc: 'イリノイ州。大型 Challenger、VFS、後期の 35・45・55 を組み立てた。', year: 1994, href: tractor.href },
  { id: 'winnipeg', type: 'factory', name: 'Winnipeg 工場', desc: 'カナダ・マニトバ州の Versatile 工場。', year: 1994, href: tractor.href },
  { id: 'jackson', type: 'factory', name: 'Jackson 工場', desc: 'ミネソタ州。DeKalb 閉鎖後の AGCO の移転先。', year: 2003, href: tractor.href },
  { id: 'omaha', type: 'factory', name: 'Omaha 工場', desc: 'ネブラスカ州。Cat と CLAAS の合弁で開設し、後に CLAAS が全て取得した。', year: 2001, href: harvester.href },
  // 出来事
  { id: 'jv97', type: 'event', name: '1997年 合弁設立', desc: 'CLAAS と Caterpillar が LEXION を共同で製造・販売する合弁会社を設立。', year: 1997, href: tractor.href },
  { id: 'sale02', type: 'event', name: '2002年 Challenger 譲渡', desc: '2001年12月に合意を発表し、2002年3月に取引が完了。', year: 2001, href: tractor.href },
]

const links: WorldLink[] = []
type Evidence = WorldLink['evidence']
function link(sources: string, targets: string, type: LinkType, label: string, evidence: Evidence, extra: { year?: number; estimated?: boolean } = {}) {
  for (const source of sources.split(' ')) {
    for (const target of targets.split(' ')) links.push({ source, target, type, label, evidence, ...extra })
  }
}

// ブランド
link('cat', 'challenger', 'brand', '展開したブランド', tractor, { year: 1987 })
link('challenger', 'ch65 ch75', 'brand', 'シリーズの機種', tractor)
link('challenger', 'ch65b ch65c ch65d ch70c ch75c ch75d ch85c ch85d', 'brand', 'シリーズの機種', serial)
link('challenger', 'ch65e ch75e ch85e ch95e', 'brand', 'シリーズの機種', handbook)
link('challenger', 'ch35 ch45 ch55', 'brand', 'シリーズの機種', rowcrop2001)
link('challenger', 'mt700 mt800', 'brand', 'シリーズの機種', mt2002)
link('claas', 'lexion', 'brand', '展開したブランド', harvester)
link('lexion', 'lx450 lx460 lx465 lx470 lx480 lx485 lxr', 'brand', 'シリーズの機種', serial)
link('cat', 'd6dsa', 'make', '製造した機械', catalog('bfd93fad4dc34613972710e66e9de905', 'D6D SA カタログ'))
link('cat', 'ag4 ag6', 'make', '製造した機械', tractor)
link('cat', 'd4bat', 'make', '試作した機械', grainews)
link('cat', 'vfs50 vfs70', 'make', '製造した機械', serial)

// 開発と世代
link('d6dsa', 'ag6', 'next', '派生した機種', tractor)
link('ag6', 'ag4', 'next', '小型版', tractor)
link('d4bat', 'ch65', 'next', '試作から生まれた量産機', grainews)
link('ag6', 'ch65', 'next', '試作から量産への流れ', tractor, { estimated: true })
link('ch65', 'ch65b', 'next', '次の世代', handbook)
link('ch65b', 'ch65c', 'next', '次の世代', handbook)
link('ch65c', 'ch65d', 'next', '次の世代', handbook)
link('ch65d', 'ch65e', 'next', '次の世代', handbook)
link('ch65', 'ch75', 'next', '大型版', tractor)
link('ch75', 'ch75c', 'next', '次の世代', serial, { estimated: true })
link('ch75c', 'ch75d', 'next', '次の世代', serial, { estimated: true })
link('ch75d', 'ch75e', 'next', '次の世代', handbook)
link('ch85c', 'ch85d', 'next', '次の世代', serial, { estimated: true })
link('ch85d', 'ch85e', 'next', '次の世代', handbook)
link('ch35 ch45 ch55', 'mt700', 'next', '次の世代', tractor, { year: 2001 })
link('ch85e ch95e', 'mt800', 'next', '次の世代', mt2002, { estimated: true })
link('cs228', 'lexion', 'next', '発展した製品', harvester, { estimated: true })

// 技術
link('cat', 'mts', 'tech', '開発した技術', grainews)
link('mts', 'ch65 ch75', 'tech', '採用した機械', tractor)
link('mts', 'ch65e ch75e ch85e ch95e', 'tech', '採用した機械', handbook)
link('mts', 'ch35 ch45 ch55', 'tech', '採用した機械', rowcrop2001)
link('mts', 'mt700 mt800', 'tech', '採用した機械', mt2002)
link('mts', 'lx465 lx485', 'tech', '採用した機械', handbook)
link('mts', 'cs228', 'tech', '採用した機械', harvester)
link('claas cat', 'terra', 'tech', '共同開発した技術', terra)
link('terra', 'cs116', 'tech', '採用した機械', terra)
link('steer', 'd4bat ch65', 'tech', '採用した機械', grainews)
link('steer', 'mt700', 'tech', '採用した機械', handbook)
link('claas', 'cs116', 'make', '製造した機械', terra)
link('claas', 'cs228', 'make', '製造した機械', claasPage)

// エンジン
link('e3306', 'ch65 ch65b ch65c ch65d ch70c', 'engine', '搭載した機械', serial)
link('e3176', 'ch75 ch75c ch75d ch75e ch85c ch65e lx480 lx485', 'engine', '搭載した機械', serial)
link('e3196', 'ch85d ch85e ch95e', 'engine', '搭載した機械', serial)
link('e3116', 'ch35 ch45', 'engine', '搭載した機械', serial)
link('e3126', 'ch55 lx450 lx460 lx465 lx470', 'engine', '搭載した機械', serial)
link('c9', 'mt700', 'engine', '搭載した機械', handbook)
link('c9', 'lxr', 'engine', '搭載した機械 (470R・475R)', serial)
link('c12', 'lxr', 'engine', '搭載した機械 (480R・485R)', serial)
link('c16', 'mt800', 'engine', '搭載した機械 (MT865)', mt2002)

// 工場
link('cat', 'davenport aurora dekalb', 'make', '運営した工場', tractor)
link('davenport', 'ch65', 'make', '製造を計画した機械', tractor, { year: 1987, estimated: true })
link('aurora', 'ch65', 'make', '組み立てた機械', tractor, { year: 1987 })
link('aurora', 'ch75', 'make', '組み立てた機械', tractor, { year: 1991 })
link('dekalb', 'ch65d', 'make', '組み立てた機械', tractor, { estimated: true })
link('dekalb', 'ch65e ch75e ch85e ch95e vfs50 vfs70', 'make', '組み立てた機械', tractor)
link('nh', 'winnipeg', 'make', '運営した工場', tractor)
link('winnipeg', 'ch35 ch45 ch55', 'make', '受託組立した機械（1999年まで）', tractor)
link('dekalb', 'ch35 ch45 ch55', 'make', '組み立てた機械（1999年から）', tractor, { year: 1999 })
link('dekalb', 'mt700', 'make', '組み立てた機械', japan, { estimated: true })
link('dekalb', 'jackson', 'next', '移転先', tractor, { year: 2003 })
link('agco', 'dekalb', 'make', '引き継いだ工場', tractor, { year: 2002 })
link('agco', 'jackson', 'make', '運営する工場', tractor, { year: 2003 })
link('cat claas', 'omaha', 'make', '合弁で開設した工場', tractor, { year: 2001 })
link('omaha', 'lxr', 'make', '組み立てた機械', tractor, { year: 2001, estimated: true })

// 提携・OEM・販売
link('nh', 'genesis', 'make', '製造した機械', tractor)
link('genesis', 'ch35 ch45 ch55', 'oem', '主要部品を共有する機械', tractor)
link('krause', 'tl2 tl3 tl4 tl5', 'oem', 'Cat 向けに製造した作業機', tillage)
link('cat', 'tl2 tl3 tl4 tl5', 'sell', '自社ブランドで販売した作業機', tillage)
link('cat claas', 'jv97', 'deal', '合弁の当事者', tractor)
link('jv97', 'lexion', 'deal', '共同で製造・販売した製品', tractor)
link('cat', 'lexion', 'sell', '北米で販売した製品', harvester, { year: 1997 })
link('claas', 'ch35 ch45 ch55', 'sell', '欧州で CLAAS カラーとして販売した機械', tractor, { year: 1997 })
link('claas', 'ch65e ch75e ch85e ch95e', 'sell', 'CLAAS 版カタログがある機械', catalog('fd5575ea03024013b31904f5c7ea372c', 'CLAAS 版カタログ (08/99)'), { year: 1999 })
link('claas', 'targo', 'make', '設計したテレハンドラー', tele)
link('cat', 'targo', 'make', '英国での生産を担った機械', tele, { year: 2000 })
link('cat agco', 'sale02', 'deal', '譲渡の当事者', tractor)
link('sale02', 'challenger', 'deal', '譲渡されたブランド', agco2002)
link('agco', 'challenger', 'brand', '引き継いだブランド', agco2002, { year: 2002 })
link('agco', 'fendt', 'brand', '展開するブランド', tractor)
link('challenger', 'fendt', 'next', '統合先のブランド', tractor, { year: 2020, estimated: true })

export const worldCat: World = { title: 'Caterpillar 農業機械', nodes, links }

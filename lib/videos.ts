/**
 * YouTube の横動画（@used_gadelog）。サイトの同じテーマのページに埋め込む（10/25〜）。
 * 題は YouTube の公開時の題と同じに。asOf は動画の数字の時点（longform/<フォルダ>/data.json の date）。
 */
export type Video = { id: string; title: string; minutes: number; asOf: string; /** 機種ページに出すときの見出し */ heading?: string };

export const VIDEOS = {
  iphoneDore: { id: "R1Aki2b5mds", title: "【中古iPhone】いま買うならどれ？17店・約7万件の相場で予算別に本気で選んだ", minutes: 10, asOf: "2026-10-21" },
  priceFactors: { id: "S8Oa_pOJ8NY", title: "【中古iPhone】どこにお金をかけるべき？ 世代・Pro・ランク・容量・電池を約7万件の相場で比べた", minutes: 9, asOf: "2026-10-23" },
  ipadDore: { id: "SHyQRQ8wAic", title: "【中古iPad】いま買うならどれ？ 16店の相場で「使い方別」に選んだ（無印・Air・mini・Pro）", minutes: 8, asOf: "2026-10-23" },
  whereToBuy: { id: "P78xAKBa274", title: "中古iPhone、店選びの正解は？16店の保証・電池表記・赤ロムを比較", minutes: 8, asOf: "2026-10-24" },
  proOrStandard: { id: "Bmp5EgeiqW0", title: "中古iPhone、Proの差額で何が増える？120Hz・望遠カメラ・容量を相場で比較", minutes: 10, asOf: "2026-10-24", heading: "Proと無印の違いを動画で見る" },
  // 10/28 公開（新型 MacBook Pro M6 の発表の翌日）
  mbpM6: { id: "iAzTGx6wsTs", title: "新型MacBook Pro M6 買う？中古のM5・M4にする？差は5.3万〜7.9万円｜新旧の違いと中古の相場で比べた", minutes: 8, asOf: "2026-10-28", heading: "新型 M6 と中古の差を動画で見る" },
  // 10/29 公開（タッチ対応の PROLED 発表の翌日・4択は 24GB・1TB でそろえた）
  mbpProled: { id: "goOpevlUKTw", title: "MacBook Pro、どれ買う？新型PROLED・新型M6・今のモデル・中古の4択を値段と違いで比べた", minutes: 8, asOf: "2026-10-29", heading: "新型2つ・今のモデル・中古の4択を動画で見る" },
  // 10/30 公開（新品の Air M5 と Pro M6 の違い・中古は Air M2 と M1 Pro）
  mbpVsAir: { id: "7NQettpZxHk", title: "MacBook ProとAir、何が違う？新品で11.5万円差｜Proにしかない6つと、Airで十分な人", minutes: 8, asOf: "2026-10-29", heading: "ProとAirの違いを動画で見る" },
  // 10/31 12:00 公開（容量の回。/iphone/price-factors の「128GBで足りる？」の後に）
  storage128: { id: "6xT8CuQi0J4", title: "中古iPhone、128GBで足りる？256GBとの差は6,200円から｜買取価格まで10機種の相場で比べた", minutes: 9, asOf: "2026-10-31", heading: "128GBで足りるかを動画で見る" },
  // 10/27 公開（電池の回。/iphone/battery に）
  battery: { id: "GcXIO15l6fU", title: "中古iPhoneのバッテリー、何%なら買っていい？85%以上が正解の理由を3.7万件の相場で", minutes: 11, asOf: "2026-10-26", heading: "中古の電池は何%なら買っていいかを動画で見る" },
  // 11/1 18:00 公開（M1 Air は 2026年でもまだ使えるか。/mac/macbook-air-m1 に）
  m1Air: { id: "lmlZcklod7E", title: "M1 MacBook Air、2026年でもまだ使える？中古8.4万円｜macOS 27対応と、買う前に知りたい弱点", minutes: 9, asOf: "2026-10-31", heading: "M1 Airがまだ使えるかを動画で見る" },
  // 月次の BEST5（11月）。iPhone の予算別ページに出す。11/2 18:00 公開
  monthly202611: { id: "FJ18j4Nw22I", title: "中古iPhoneおすすめBEST5【2026年11月】4万・5万・7万・10万・15万円の正解を3.7万件の相場で", minutes: 10, asOf: "2026-11-01", heading: "予算別のBEST5を動画で見る" },
  howOld: { id: "T7ltgSB-4XM", title: "中古iPhoneは何世代まで買っていい？iOS 27・修理の期間・相場で最低ラインを決めた", minutes: 9, asOf: "2026-10-25", heading: "何世代前まで買っていいかを動画で見る" },
  // 11/3 16時台に公開（予約の 11/5 18:00 を前倒し）。買取ページ（/iphone/<slug>/kaitori）とショート kaitoriswap と同じ考え方
  sellSwap: { id: "MSsibdtHR1E", title: "iPhoneを売って買い替えると実質いくら？13→14は+28,980円｜買取3店と中古相場で計算", minutes: 9, asOf: "2026-11-03", heading: "売って買い替えるといくら足すかを動画で見る" },
  // 11/7 12:00 公開（iPad 何世代まで。/ipad/how-long に）
  ipadHowOld: { id: "X-QOob6x4N0", title: "中古iPadは何世代まで買っていい？無印は第9世代から｜相場4.3万円", minutes: 10, asOf: "2026-11-06", heading: "何世代前まで買っていいかを動画で見る" },
  // 11/6 11時台に公開（今は買うな。17e・18 Pro・18 Pro Max の機種ページに）
  jirai: { id: "4jeD0o26_U4", title: "今は買うな｜中古iPhone 地雷6台・正解3台【2026年11月】", minutes: 10, asOf: "2026-11-06", heading: "今は買わないほうがいい機種を動画で見る" },
  // 11/8 12:00 公開（Pixel を1年あたりで比べる。/pixel/how-long と Pixel 6〜10 系の機種ページに）
  pixelPerYear: { id: "Zs1ZtFqdnuQ", title: "安いPixelほど損？中古6a・7a・8a、1年あたりで4倍の差【2026年11月】", minutes: 9, asOf: "2026-11-07", heading: "Pixel を「1年あたり」で比べた動画を見る" },
  // 11/12 0時台に公開（Apple Watch いま買うならどれ。健康機能・便利機能の章つき。/watch に）
  watchDore: { id: "WcYKNKIuH4c", title: "中古Apple Watch、いま買うならどれ？Series 9が3.8万円で正解｜SE・Series・Ultraを8,654件の相場で比較【2026年11月】", minutes: 10, asOf: "2026-11-11", heading: "いま買うならどの Apple Watch かを動画で見る" },
  // 11/13 夕方に公開（13 は今買いか。14・15 との差と、買う前に見る3つ。/iphone/iphone-13 に）
  iphone13Now: { id: "RZDic1sW4p0", title: "中古iPhone 13は今買い？相場5万800円｜14・15との差と、買う前に見る3つ【2026年11月】", minutes: 9, asOf: "2026-11-13", heading: "iPhone 13 がいま買いかを動画で見る" },
  // 11/15 12:00 公開（16 は今買いか。新品との差・未使用品・ランクBの256GB。/iphone/iphone-16 に）
  iphone16Now: { id: "YSnBsKwo_2c", title: "中古iPhone 16は今買い？新品との差は1万9,000円｜未使用品は新品より高い【2026年11月】", minutes: 9, asOf: "2026-11-13", heading: "iPhone 16 がいま買いかを動画で見る" },
  // 11/20 公開（予約の 11/21 12:00 を前倒し。12 は今買いか。128GB・電池85%以上・画面修理は本体より高い。/iphone/iphone-12 に）
  iphone12Now: { id: "-xnkA3ao01I", title: "中古iPhone 12は今買い？相場3万6,080円｜画面修理は本体より高い4万5,800円【2026年11月】", minutes: 9, asOf: "2026-11-19", heading: "iPhone 12 がいま買いかを動画で見る" },
  // 11/24 12:00 公開（15 は今買いか。14 との差は USB-C と A16・保証1年の店。/iphone/iphone-15 に）
  iphone15Now: { id: "4P5c1LG_57s", title: "中古iPhone 15は今買い？相場9万980円｜14との差2.6万円はUSB-Cの差【2026年11月】", minutes: 9, asOf: "2026-11-22", heading: "iPhone 15 がいま買いかを動画で見る" },
  // 11/23 公開（SE 3 まだ使う？電池交換か、14 Pro・15・17e に替えるか。/iphone/iphone-se-3rd-gen に）
  // 12/3 12:00 公開（XR・XS まだ使う？電池交換か、12・13 Pro・15 に替えるか。/iphone/iphone-xr・iphone-xs に）
  xrxsKeep: { id: "8wRcYh7III8", title: "iPhone XR・XS、まだ使う？電池交換は売値の2倍｜iOS 27が来ない今、替えるなら12・13 Pro・15【2026年12月】", minutes: 8, asOf: "2026-12-01", heading: "XR・XS をまだ使うか・替えるかを動画で見る" },
  // 12/4 12:00 公開（12 Pro・13 Pro まだ使う？13 Pro は電池交換、替えるなら 15 Pro・17。/iphone/iphone-12-pro・iphone-13-pro に）
  pro1213Keep: { id: "bu9teN9Q5uU", title: "iPhone 12 Pro・13 Pro、まだ使う？電池1.6万円の答え｜13 Proは続投、替えるなら15 Proか17【2026年12月】", minutes: 8, asOf: "2026-12-03", heading: "12 Pro・13 Pro をまだ使うか・替えるかを動画で見る" },
  // 12/5 12:00 公開（13 mini・12 mini まだ使う？13 mini は電池交換、替えるなら 15・17e。/iphone/iphone-12-mini・iphone-13-mini に）
  miniKeep: { id: "3_C520X12gs", title: "iPhone 13 mini・12 mini、まだ使う？12 miniは電池交換が売値超え｜小さいまま続けるか、15・17eか【2026年12月】", minutes: 9, asOf: "2026-12-04", heading: "13 mini・12 mini をまだ使うか・替えるかを動画で見る" },
  se2Keep: { id: "Mn2FL3O2lac", title: "iPhone SE（第2世代）、まだ使う？電池交換は売値の約1.7倍｜あと1.4万円でSE3、小さいままなら13 mini【2026年12月】", minutes: 9, asOf: "2026-12-02", heading: "SE 2 をまだ使うか・替えるかを動画で見る" },
  se3Keep: { id: "oKXwnypRDVs", title: "iPhone SE（第3世代）、まだ使う？電池交換は1万2,000円｜替えるなら14 Pro・15・17eで何が増える？【2026年11月】", minutes: 8, asOf: "2026-11-23", heading: "SE 3 をまだ使うか・替えるかを動画で見る" },
  // 11/25 12:00 公開（17e を新品で買うか、同じ値段の中古の 15 Pro・16 か。/iphone/iphone-17e・iphone-15-pro に）
  e17VsUsed: { id: "ARXtjpbIF2E", title: "17eを新品で買う？同じ12.5万円で中古の15 Pro・16？｜増える機能と、新品にしかないもの【2026年11月】", minutes: 8, asOf: "2026-11-23", heading: "新品の17eと中古の15 Pro・16の比較を動画で見る" },
  // 11/26 14時台公開（12・11 まだ使う？12 は電池交換・11 は売って13。/iphone/iphone-11 に。12 のページは今買いの回のまま）
  keep1211: { id: "70oYNTqwgRU", title: "iPhone 12・11、まだ使う？電池交換は同じ1万5,600円、答えは逆｜替えるなら13・15・17e【2026年11月】", minutes: 8, asOf: "2026-11-26", heading: "iPhone 11 をまだ使うか・替えるかを動画で見る" },
  // 11/27 0時台公開（Amazon ブラックフライデーの新品 Air と中古。1TB はセールの新品が中古より安い。/iphone/iphone-air に）
  bfAir: { id: "HCX_rp7YzvQ", title: "ブラックフライデー、Amazonの新品iPhone Airと中古どっちが安い？1TBは新品が安い【2026年11月】", minutes: 8, asOf: "2026-11-27", heading: "セールの新品 Air と中古の比較を動画で見る" },
  // 11/28 12:00 公開（14 まだ使う？電池交換か、15・16e・17 に替えるか。/iphone/iphone-14 に）
  keep14: { id: "wfkUgsa8R_o", title: "iPhone 14、まだ使う？電池交換は1万7,200円｜替えるなら15・16e・17で何が増えて、何が減る？【2026年11月】", minutes: 8, asOf: "2026-11-27", heading: "iPhone 14 をまだ使うか・替えるかを動画で見る" },
  // 12/1 公開（月次の BEST5・12月。5・7・9・11・15万円＝13・13 Pro・15・15 Pro・17。iPhone の予算別ページに出す）
  monthly202612: { id: "8aCta8Mm1mg", title: "中古iPhoneおすすめBEST5【2026年12月】5万・7万・9万・11万・15万円の正解と、新品より高い3台", minutes: 9, asOf: "2026-11-30", heading: "予算別のBEST5を動画で見る" },
  // 12/6 12:00 公開（あと何年まとめ・全19機種。/iphone/how-long に）
  howLongSummary: { id: "_ees-4OS8j4", title: "iPhone 13・SE 3・12・11、あと何年使える？全19機種の答え｜電池交換か買い替えか一発判定【2026年12月】", minutes: 9, asOf: "2026-12-03", heading: "全19機種があと何年使えるかを動画で見る" },
  // 12/7 12:00 公開（iPad 第9世代 まだ使う？電池修理 1.6万円か、新品 A16・中古 Air 5・mini 6 か。/ipad/ipad-9th-gen に）
  ipad9Keep: { id: "Dm5DO_wCWpA", title: "iPad（第9世代）、まだ使う？電池修理1.6万円の答え｜新品A16が7.48万円・Air第5世代も7.1万円【2026年12月】", minutes: 8, asOf: "2026-12-05", heading: "iPad（第9世代）をまだ使うか・替えるかを動画で見る" },
  // 12/8 12:00 公開（Pixel 7a・8a まだ使う？電池交換か Pixel 8a・8・9a か。/pixel/pixel-7a・pixel-8a に）
  pixel7a8aKeep: { id: "PnzihMV3q94", title: "Pixel 7a・8a、まだ使う？保証5年と7年で1年あたり2.4倍差｜電池交換1.5万円かPixel 8・9aか【2026年12月】", minutes: 8, asOf: "2026-12-06", heading: "Pixel 7a・8a をまだ使うか・替えるかを動画で見る" },
  // 12/10 12:00 公開（Android のアップデート期限。Pixel 以外の Android 機種ページと Pixel の動画がない機種に）
  androidHowLong: { id: "I1Y3rtIoQys", title: "Android、あと何年使える？Pixel・Galaxy・Xperia・AQUOSの期限まとめ【2026年12月】", minutes: 8, asOf: "2026-12-09", heading: "Android のアップデートがあと何年続くかを動画で見る" },
  // 12/11 12:00 公開（同じ iPhone の店ごとの値段の差と、その正体＝電池・保証。/iphone/where-to-buy の 10/24 の回と入れ替え）
  shopPriceGap: { id: "tmTZVZR7_8U", title: "同じiPhoneでも店で1.5万円違う｜15・13・SE3を18店で比べた、差の正体は電池と保証【2026年12月】", minutes: 8, asOf: "2026-12-11", heading: "同じ iPhone が店でいくら違うかを動画で見る" },
  // 12/13 13:44 公開（年末に買うか初売りまで待つか。iPhone 13・15 のページに 1/7 まで出す＝ゲオの年末セールの枠と同じページ）
  yearEnd: { id: "MCWq2NGaYKg", title: "中古iPhone、年末に買う？初売りまで待つ？｜13は2か月で1円も下がらず、17 Pro Maxは1万4,500円安【2026年12月】", minutes: 8, asOf: "2026-12-13", heading: "年末に買うか初売りまで待つかを動画で見る" },
  // 12/14 12:00 公開（安い中古Android 2万〜6万円台 買っていい4台・やめとけ4台。対象8機種のうち専用回がない機種に出す）
  cheapAndroidJudge: { id: "CorGO3VsPkA", title: "安い中古Android、買っていい4台・やめとけ4台｜2万〜6万円台の正解を1年あたりで判定【2026年12月】", minutes: 9, asOf: "2026-12-13", heading: "2万〜6万円台の中古Androidの判定を動画で見る" },
  // 12/16 12:00 公開（電池交換 全機種いくら？交換で得する機種・売って買い替える5機種。/iphone/battery の 10/26 の回と入れ替え）
  batterySwap: { id: "vgvdCT7HCnY", title: "iPhoneの電池交換、全機種いくら？80%で交換して得する機種・売って買い替えるべき5機種【2026年12月】", minutes: 8, asOf: "2026-12-15", heading: "電池交換と買い替え、どっちが得かを動画で見る" },
  // 12/17 12:00 公開（親に買う中古iPhone：迷ったら14・字なら15 Plus・ホームボタンならSE3、避けたいSE2とmini。/iphone/guide）
  parentIphone: { id: "4Q0_O1fDFTA", title: "親に中古iPhoneを買うならどれ？画面・電池・見守りで選ぶ正解3台と、安いけど避けたい2台【2026年12月】", minutes: 8, asOf: "2026-12-15", heading: "親に買うならどれかを動画で見る" },
  // 12/18 12:00 公開（中古iPad 買っていい4台・やめとけ4台。第9世代は専用回のまま、その他の対象機種ページに）
  ipadJudge: { id: "iIDRDmFspPo", title: "中古iPad、買っていい4台・やめとけ4台｜2万円台〜9万円台の正解と最低ライン【2026年12月】", minutes: 9, asOf: "2026-12-17", heading: "買っていい4台・やめとけ4台を動画で見る" },
  // 12/21 12:00 公開（型落ち中古Galaxy 買っていい3台・やめとけ3台。Galaxy のスマホは期限の回より先に）
  galaxyJudge: { id: "_hi69lHtnd0", title: "型落ち中古Galaxy、買っていい3台・やめとけ3台｜S24・Z Flip6・S22を1年あたりで判定【2026年12月】", minutes: 8, asOf: "2026-12-20", heading: "買っていい3台・やめとけ3台を動画で見る" },
  // 12/22 公開（画面割れ: 直すか、割れたまま売って買い替えるか。買取価格を使う回なので /iphone/kaitori に）
  screenCrack: { id: "YUI1IPMdPN4", title: "iPhone画面修理はいくら？直す？買い替える？5機種は買い替えがオトク｜修理代と中古相場で判定【2026年12月】", minutes: 9, asOf: "2026-12-22", heading: "画面が割れたら直すか・売って買い替えるかを動画で見る" },
  // 12/23 18:00 公開（5万円前後の6台: SE3・12・13・Pixel 7a・8・AQUOS sense9 を1年あたりで比べる。/sumaho/budget/under-50000・/pixel/budget/under-50000 に。機種ページは専用回・判定の回のまま）
  under50k: { id: "n-JAkf_sLXQ", title: "予算5万円の中古スマホ、iPhoneとAndroidどっちが長く使える？6台勝ち抜き戦｜1年あたりで決着【2026年12月】", minutes: 9, asOf: "2026-12-22", heading: "5万円でiPhoneとAndroidのどっちが長く使えるかを動画で見る" },
  // 12/25 18:00 公開（SE から替えると何が変わる？ホームボタンなしの操作・13 mini・13・15。SE3 は待つ答え。SE3 の機種ページで 11/23 の回と入れ替え。SE2 は専用回のまま）
  seSwitch: { id: "h_eXaBFQM7o", title: "iPhone SEから替えると何が変わる？ホームボタンなしで困る3つ｜13 mini・13・15、SE2とSE3で答えは逆【2026年12月】", minutes: 9, asOf: "2026-12-24", heading: "SE から替えると何が変わるかを動画で見る" },
  // 12/26 18:00 公開（待つと下がる？3か月の相場。/iphone/resale-value と 17 Pro Max に）
  buy2027: { id: "H3PNQ5AEWAY", title: "2027年、中古iPhoneは待つと下がる？買っていい6台・急がない6台｜17 Pro Maxは3か月で2.5万円安【2026年12月】", minutes: 9, asOf: "2026-12-25", heading: "中古iPhoneは待つと下がるかを動画で見る" },
  // 12/28 19:00 公開（銀行アプリが使えなくなる iPhone。/iphone/bank-app と 8・X に）
  bankApp: { id: "busFbNDAlPM", title: "iPhone 8・X、銀行アプリが使えなくなる？XRは更新でOK、替えるなら3.1万円のSE3か13【2026年12月】", minutes: 9, asOf: "2026-12-26", heading: "更新で済む機種・替える機種を動画で見る" },
  // 12/29 18:00 公開（Appleの初売り 1/2〜1/5 と中古の比較。17e・17・16・Air の機種ページに 1/5 まで出し、過ぎたら元の回に戻る）
  hatsuuri2027: { id: "bIXZawy1cWI", title: "Appleの初売りと中古iPhone、どっちが安い？17e・17・16・Airで答えは逆【2027年1月】", minutes: 9, asOf: "2026-12-29", heading: "Appleの初売りと中古のどっちが安いかを動画で見る" },
  // 12/30 18:00 公開（16e を1年半使って売った実録。/iphone/iphone-16e に）
  iphone16eReview: { id: "2NEIomXBDeI", title: "iPhone 16eを1年半使って売った本音｜非正規修理で査定5.4万円ダウン？電池93%の実測と今中古で買う答え【2027年1月】", minutes: 10, asOf: "2026-12-28", heading: "16e を1年半使って売った記録を動画で見る" },
  // 12/31 18:00 公開（下取り4社と買取6社の比較。/iphone/kaitori に）
  tradeInVsBuyback: { id: "iTxhBA56Joo", title: "iPhoneの下取り、最大6.3万円差！キャリア・Apple・買取6社を全部比べた｜SE3・13〜16【2027年1月】", minutes: 9, asOf: "2026-12-31", heading: "下取りと買取のどっちが高いかを動画で見る" },
  // 1/1 18:00 公開（SE2 を2027年も使うか。/iphone/iphone-se-2nd-gen に）
  se2In2027: { id: "fVGbmOALHII", title: "iPhone SE2、2027年も使う？電池交換1.2万円が高くつく人・得する人【2027年1月】", minutes: 10, asOf: "2026-12-31", heading: "SE 2 を2027年も使うかを動画で見る" },
  // 1/2 18:00 公開（iPhone 11 を2027年も使うか。/iphone/iphone-11 で 11/26 の回と入れ替え）
  iphone11In2027: { id: "yi7RaPEogSs", title: "iPhone 11、2027年も使う？秋に節目が2つ｜替えるなら13・15 Pro・17eどれ？【2027年1月】", minutes: 9, asOf: "2027-01-01", heading: "iPhone 11 を2027年も使うかを動画で見る" },
} satisfies Record<string, Video>;

/**
 * 機種ページに出す横動画。Proと無印の回は iPhone 13〜17 の無印・Pro・Pro Max を比べている。
 * 何世代までの回は X〜12・SE（第2・第3世代）の iOS 27 対応・修理の期間・相場が中心（10/25〜）
 */
export function videoForModel(model: string): Video | null {
  // 中古の相場が新品より高い機種（地雷の回）
  if (/^iPhone 18 Pro( Max)?$/.test(model)) return VIDEOS.jirai;
  // 年末の回（12/13〜1/7）: 13・15 はゲオの年末セールの枠と合わせてこの回を出す
  if ((model === "iPhone 13" || model === "iPhone 15") && new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10) <= "2027-01-07") return VIDEOS.yearEnd;
  // 初売りの回（〜1/5）: 動画で比べた4機種。初売りが終わったら元の回に戻す
  if (/^iPhone (17e|17|16|Air)$/.test(model) && new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10) <= "2027-01-05") return VIDEOS.hatsuuri2027;
  // 機種そのものの回がある機種は、Proと無印の回より先に（1ページに1本）
  if (model === "iPhone 13") return VIDEOS.iphone13Now;
  if (model === "iPhone 16") return VIDEOS.iphone16Now;
  if (model === "iPhone 16e") return VIDEOS.iphone16eReview;
  if (model === "iPhone 12") return VIDEOS.iphone12Now;
  if (model === "iPhone 15") return VIDEOS.iphone15Now;
  if (model === "iPhone 8" || model === "iPhone 8 Plus" || model === "iPhone X") return VIDEOS.bankApp;
  if (model === "iPhone 17 Pro Max") return VIDEOS.buy2027;
  if (model === "iPhone SE (第3世代)") return VIDEOS.seSwitch;
  if (model === "iPhone SE (第2世代)") return VIDEOS.se2In2027;
  if (model === "iPhone XR" || model === "iPhone XS") return VIDEOS.xrxsKeep;
  if (model === "iPhone 12 Pro" || model === "iPhone 13 Pro") return VIDEOS.pro1213Keep;
  if (model === "iPhone 12 mini" || model === "iPhone 13 mini") return VIDEOS.miniKeep;
  if (model === "iPhone 11") return VIDEOS.iphone11In2027;
  if (model === "iPhone 14") return VIDEOS.keep14;
  if (model === "iPhone Air") return VIDEOS.bfAir;
  if (model === "iPhone 17e" || model === "iPhone 15 Pro") return VIDEOS.e17VsUsed;
  if (/^iPhone 1[3-7]( Pro( Max)?)?$/.test(model)) return VIDEOS.proOrStandard;
  // 4択の回の中心（中古の M5 Pro 24GB・1TB と、16インチ M5 Pro）
  if (/^MacBook Pro 1[46]インチ M5 Pro$/.test(model)) return VIDEOS.mbpProled;
  // 新型 M6 の回で比べた MacBook Pro 14インチ（M5・M5 Pro・M4・M3・M1 Pro）
  if (/^MacBook Pro 14インチ (M5( Pro)?|M4|M3|M1 Pro)$/.test(model)) return VIDEOS.mbpM6;
  // ProとAirの回で比べた Air（新品の M5・中古の M2）
  if (/^MacBook Air 13インチ (M2|M5)$/.test(model)) return VIDEOS.mbpVsAir;
  if (model === "MacBook Air M1") return VIDEOS.m1Air;
  if (model === "iPad (第9世代)") return VIDEOS.ipad9Keep;
  if (model === "iPad (第8世代)" || model === "iPad (第10世代)" || model === "iPad (A16)" || model === "iPad Air (第5世代)" || model === "iPad Air 11インチ (M2)" || model === "iPad mini (第5世代)" || model === "iPad mini (第6世代)" || model === "iPad Pro 11インチ (第1世代)") return VIDEOS.ipadJudge;
  if (/^iPhone (1[12]( mini| Pro( Max)?)?|X[SR]?( Max)?|SE \(第[23]世代\))$/.test(model)) return VIDEOS.howOld;
  if (model === "Pixel 7a" || model === "Pixel 8a") return VIDEOS.pixel7a8aKeep;
  if (model === "Pixel 8" || model === "Pixel 9a" || model === "Pixel 6a" || model === "AQUOS sense9" || model === "AQUOS wish4" || model === "Xperia 10 V") return VIDEOS.cheapAndroidJudge;
  if (model === "Galaxy S22" || model === "Galaxy S23" || model === "Galaxy S24" || model === "Galaxy S24 FE" || model === "Galaxy S24 Ultra" || model === "Galaxy Z Flip6" || model === "Galaxy A25 5G") return VIDEOS.galaxyJudge;
  // Pixel を1年あたりで比べた回（6・6 Pro・6a・7・7 Pro・7a・8・8 Pro・8a・9・9a・10・10a）
  if (/^Pixel ([6-9]( Pro)?|[6-9]a|10a?)$/.test(model)) return VIDEOS.pixelPerYear;
  // Android のアップデート期限の回（スマホのみ。Galaxy Tab・Watch は除く）
  if (/^(Pixel (?!Watch)|Galaxy (?!Tab|Watch)|Xperia |AQUOS |OPPO |Xiaomi )/.test(model)) return VIDEOS.androidHowLong;
  return null;
}

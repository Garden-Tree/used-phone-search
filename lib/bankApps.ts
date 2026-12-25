/**
 * 銀行アプリの iOS の引き上げ（2026-12-25〜。/iphone/bank-app）。
 * official: 銀行の公式のお知らせを読んで確認。false は公式ページを開けず、報道で確認したもの（ページにもそう書く）。
 * 日程・条件が変わったら、ここと BANK_CHECKED を直す
 */
export type BankApp = {
  name: string;
  /** 必要な iOS */
  need: "18" | "18.7.7";
  /** ボタン用の短い名前 */
  short: string;
  /** 全部ではなく一部だけ止まるとき（「振込などが」） */
  part?: string;
  /** 始まる日（iOS 18 に上げられない機種から見た日） */
  day: string;
  /** いつから */
  start: string;
  /** 何が使えなくなるか */
  stop: string;
  /** iOS を上げられないとき（お知らせに書いてあることだけ） */
  alt: string | null;
  official: boolean;
  url: string;
};

export const BANK_CHECKED = "2026-12-25";
/** 公式ページを開けなかった銀行の出典 */
export const BANK_NEWS_SOURCE = "https://www.itmedia.co.jp/news/article/2612/23/2000004331/";
/** iOS 18.7.7 の対象機種（XR・XS・XS Max・11 以降・SE 第2/第3世代） */
export const IOS1877_SOURCE = "https://support.apple.com/ja-jp/126793";

export const BANK_APPS: BankApp[] = [
  {
    name: "三井住友銀行", need: "18",
    short: "三井住友", day: "12/23",
    start: "12月23日から順次", stop: "三井住友銀行アプリ",
    alt: "SMBCセーフティパスを登録したiPhoneは、ブラウザでもログインできなくなる。窓口か、条件を満たす別のスマホで解除", official: true,
    url: "https://www.smbc.co.jp/kojin/spaplli/directapp/news/support/20261221.html",
  },
  {
    name: "三菱UFJ銀行", need: "18",
    short: "三菱UFJ", day: "12/23", part: "振込などが",
    start: "12月23日から順次（アプリは2027年1月中）", stop: "振込・ことら送金・Pay-easyなど（2027年1月中を目途にアプリも）",
    alt: "残高や入出金明細は、アプリの更新までは見られる", official: true,
    url: "https://www.bk.mufg.jp/emeg/20_1875.html",
  },
  {
    name: "ドコモSMTBネット銀行", need: "18.7.7",
    short: "ドコモSMTB", day: "12/24",
    start: "12月28日10時から順次（iOS 18 未満は12月24日17時から）", stop: "スマートフォンアプリ",
    alt: "パソコンなどのWEBサイト（事前にパスキーの登録）・キャッシュカード。提携NEOBANK支店はWEBサイトを使えない", official: true,
    url: "https://www.netbk.co.jp/contents/company/info/2026/1222_006827.html",
  },
  {
    name: "みずほ銀行", need: "18",
    short: "みずほ", day: "12/25",
    start: "12月25日から", stop: "みずほ銀行アプリ", alt: "ブラウザ版の「みずほダイレクト」", official: false,
    url: BANK_NEWS_SOURCE,
  },
  {
    name: "ゆうちょ銀行", need: "18.7.7",
    short: "ゆうちょ", day: "12/28",
    start: "12月28日から順次", stop: "ゆうちょ通帳アプリ・ゆうちょ認証アプリ",
    alt: "ゆうちょダイレクト（送金にはトークンが必要で、使い始めるまで約1か月）・ATM・窓口", official: true,
    url: "https://www.jp-bank.japanpost.jp/news/2026/news_id002654.html",
  },
  {
    name: "りそなグループ", need: "18.7.7",
    short: "りそな", day: "12/28",
    start: "12月28日から", stop: "りそなグループアプリ", alt: null, official: false,
    url: BANK_NEWS_SOURCE,
  },
  {
    name: "auじぶん銀行", need: "18.7.7",
    short: "auじぶん", day: "12/28",
    start: "12月28日から順次", stop: "じぶん銀行アプリ",
    alt: "インターネットバンキング（パソコン推奨）。スマホ認証・ATMロックなどは解除しないと一部の取引やATMが使えない", official: true,
    url: "https://www.jibunbank.co.jp/announcement/important/detail/a75675532314f9d5fd73154536d3a59a075bed43ec2bd7ca76d935e919ed1344/index.html",
  },
];

/** 銀行以外で、同じ時期に iOS の条件を上げたアプリ（公式のお知らせで確認）。stop: 止まる日が決まっているか */
export type OtherApp = { name: string; need: string; status: string; stop: boolean; note: string; url: string };
export const OTHER_APPS: OtherApp[] = [
  { name: "PayPay", need: "iOS 18〜", status: "おすすめの条件", stop: false, note: "18 未満で使えなくなるかは発表されていない", url: "https://paypay.ne.jp/notice/20261222/f-01/" },
  { name: "楽天証券", need: "iOS 18〜", status: "12/24夕方に終了", stop: true, note: "iSPEED・iSPEED 先物・iSPEED FX・iGrow の4つ", url: "https://www.rakuten-sec.co.jp/web/info/info20261224-01.html" },
  { name: "楽天グループの各アプリ", need: "iOS 18.7.11〜", status: "更新のお願い", stop: false, note: "上げられない iPhone は使えなくなる可能性がある。ウェブサイトを案内", url: "https://ichiba.faq.rakuten.net/detail/000031258" },
];

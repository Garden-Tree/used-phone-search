/**
 * 銀行アプリの iOS の引き上げ（2026-12-25〜。/iphone/bank-app）。
 * official: 銀行の公式のお知らせを読んで確認。false は公式ページを開けず、報道で確認したもの（ページにもそう書く）。
 * 日程・条件が変わったら、ここと BANK_CHECKED を直す
 */
export type BankApp = {
  name: string;
  /** 必要な iOS */
  need: "18" | "18.7.7";
  /** 図の帯: from は BANK_DAYS の何番目から。need はその帯で対象になる iOS */
  bars: { from: number; need: "18" | "18.7.7"; label: string }[];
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

/** 図の横軸。最後の「1月」だけは月 */
export const BANK_DAYS = ["12/23", "24", "25", "26", "27", "28", "1月"];

export const BANK_APPS: BankApp[] = [
  {
    name: "三井住友銀行", need: "18",
    bars: [{ from: 0, need: "18", label: "iOS 18 未満" }],
    start: "12月23日から順次", stop: "三井住友銀行アプリ",
    alt: "SMBCセーフティパスを登録したiPhoneは、ブラウザでもログインできなくなる。窓口か、条件を満たす別のスマホで解除", official: true,
    url: "https://www.smbc.co.jp/kojin/spaplli/directapp/news/support/20261221.html",
  },
  {
    name: "三菱UFJ銀行", need: "18",
    bars: [{ from: 0, need: "18", label: "iOS 18 未満は振込など" }, { from: 6, need: "18", label: "アプリ" }],
    start: "12月23日から順次（アプリは2027年1月中）", stop: "振込・ことら送金・Pay-easyなど。2027年1月中を目途にアプリも",
    alt: "残高や入出金明細は、アプリの更新までは見られる", official: true,
    url: "https://www.bk.mufg.jp/emeg/20_1875.html",
  },
  {
    name: "ドコモSMTBネット銀行", need: "18.7.7",
    bars: [{ from: 1, need: "18", label: "iOS 18 未満" }, { from: 5, need: "18.7.7", label: "18.7.7 未満" }],
    start: "12月28日10時から順次（iOS 18 未満は12月24日17時から）", stop: "スマートフォンアプリ",
    alt: "パソコンなどのWEBサイト（事前にパスキーの登録）・キャッシュカード。提携NEOBANK支店はWEBサイトを使えない", official: true,
    url: "https://www.netbk.co.jp/contents/company/info/2026/1222_006827.html",
  },
  {
    name: "みずほ銀行", need: "18",
    bars: [{ from: 2, need: "18", label: "iOS 18 未満" }],
    start: "12月25日から", stop: "みずほ銀行アプリ", alt: "ブラウザ版の「みずほダイレクト」", official: false,
    url: BANK_NEWS_SOURCE,
  },
  {
    name: "ゆうちょ銀行", need: "18.7.7",
    bars: [{ from: 5, need: "18.7.7", label: "18.7.7 未満" }],
    start: "12月28日から順次", stop: "ゆうちょ通帳アプリ・ゆうちょ認証アプリ",
    alt: "ゆうちょダイレクト（送金にはトークンが必要で、使い始めるまで約1か月）・ATM・窓口", official: true,
    url: "https://www.jp-bank.japanpost.jp/news/2026/news_id002654.html",
  },
  {
    name: "りそなグループ", need: "18.7.7",
    bars: [{ from: 5, need: "18.7.7", label: "18.7.7 未満" }],
    start: "12月28日から", stop: "りそなグループアプリ", alt: null, official: false,
    url: BANK_NEWS_SOURCE,
  },
  {
    name: "auじぶん銀行", need: "18.7.7",
    bars: [{ from: 5, need: "18.7.7", label: "18.7.7 未満" }],
    start: "12月28日から順次", stop: "じぶん銀行アプリ",
    alt: "インターネットバンキング（パソコン推奨）。スマホ認証・ATMロックなどは解除しないと一部の取引やATMが使えない", official: true,
    url: "https://www.jibunbank.co.jp/announcement/important/detail/a75675532314f9d5fd73154536d3a59a075bed43ec2bd7ca76d935e919ed1344/index.html",
  },
];

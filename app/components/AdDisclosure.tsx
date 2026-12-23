import { SHOPS } from "@/lib/shops";

// Amazon の店を有効にしたとき（lib/shops.ts）だけ、Amazon の表記を出す
const HAS_AMAZON = SHOPS.some((s) => s.marketplace === "amazon");

const YAHOO_ATTRIBUTION = `<!-- Begin Yahoo! JAPAN Web Services Attribution Snippet -->
<span style="margin:15px 15px 15px 15px"><a href="https://developer.yahoo.co.jp/sitemap/">Webサービス by Yahoo! JAPAN</a></span>
<!-- End Yahoo! JAPAN Web Services Attribution Snippet -->`;

// ステマ規制（景品表示法・2023年10月施行）対応の広告表記
export default function AdDisclosure({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="text-xs text-ink-mute">
        <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-ground text-ink-mute font-bold">PR</span>
        本ページはアフィリエイト広告を利用しています。
      </p>
    );
  }

  return (
    <p className="text-xs text-ink-mute mb-4 leading-relaxed">
      ※ 当サイトはアフィリエイト広告（A8.net 等）を利用しており、リンク経由で商品が購入された場合に報酬を受け取ることがあります。
      <br className="hidden md:block" />
      価格・在庫状況は取得時点のものです。最新情報は各ショップのページでご確認ください。
      <br />
      {/* Amazon アソシエイト・プログラム参加規約の表記と、Creators API の価格表示の注意書き（Amazon の掲載は lib/shops.ts で有効にしたとき） */}
      {HAS_AMAZON && (
        <>
          Amazonのアソシエイトとして、当サイトは適格販売により収入を得ています。
          Amazon の価格・在庫は表示の時点（カードの「○時点」）のものです。購入時には Amazon.co.jp の表示が適用されます。
          <br />
        </>
      )}
      {/* 楽天ウェブサービス利用規約に基づくクレジット表記 */}
      <a href="https://webservice.rakuten.co.jp/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand-800">
        Supported by Rakuten Developers
      </a>
      <br />
      {/* Yahoo!デベロッパーネットワークのクレジット（指定の HTML をそのまま使う。色・大きさを変えない。https://developer.yahoo.co.jp/attribution/） */}
      <span dangerouslySetInnerHTML={{ __html: YAHOO_ATTRIBUTION }} />
    </p>
  );
}

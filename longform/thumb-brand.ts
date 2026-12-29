/**
 * 横動画サムネイルの共通ブランド定義（カラー A/B プール・フォントローダー）。
 * 12/29 ユーザー決定:
 *   - 主役日本語は「コーポレート・ロゴ ver3 Bold（CorpLogoV3）」固定
 *   - アクセント（源暎きわみゴ / マキナス 4 Flat / Yusei Magic）と数字（Barlow Condensed / Oswald / Anton）、
 *     カラー4案（C1 / C2 / C4 / C7、クリーム C5 は除外）は A/B テストで本命を決定する（1/12 判定予定）。
 *
 * Satori（next/og の ImageResponse）対策として、登録ウェイトはすべて 400 で統一している。
 * JSX 側でも必ず fontWeight: 400 を指定すること。
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type BrandPaletteKey = "C1" | "C2" | "C4" | "C7";

export const BRAND_PALETTES = {
  /** 案A-1: 検品タグ（オフ白方眼×藍縦帯×山吹座布団×価格赤） */
  C1: {
    label: "C1 オフ白方眼×藍帯×山吹",
    bg: "#F6F7F9",
    grid: "#E5E7EB",
    spine: "#1E1B4B",
    ink: "#111827",
    accent: "#F5D000",
    price: "#C8231B",
    sub: "#4338CA",
    shadow: "#1E1B4B",
  },
  /** 案A-2: 山吹全面×藍縦帯（勝ち色黄×サイト藍の統一版。A/B 1案目の軸） */
  C2: {
    label: "C2 山吹全面×藍帯",
    bg: "#F5D000",
    spine: "#1E1B4B",
    ink: "#1E1B4B",
    price: "#C8231B",
    outline: "#FFFFFF",
    tagBg: "#1E1B4B",
    tagFg: "#F5D000",
  },
  /** 案B-2: 深藍方眼×アンバー橙縦帯×白（暗背景・計測器感） */
  C4: {
    label: "C4 深藍方眼×アンバー橙",
    bg: "radial-gradient(circle at 76% 48%, #2B2863 0%, #1E1B4B 48%, #141236 100%)",
    bgFlat: "#141236",
    grid: "#C7D2FE",
    spine: "#F69B55",
    ink: "#EEF2FF",
    accent: "#F69B55",
    border: "#B45309",
    outline: "#0D0B26",
  },
  /** 案D: 深藍方眼×アシッドライム縦帯×赤（ずんだもん色調和） */
  C7: {
    label: "C7 深藍方眼×アシッドライム",
    bg: "#1E1B4B",
    grid: "#D4FF00",
    spine: "#D4FF00",
    ink: "#FFFFFF",
    accent: "#D4FF00",
    accentInk: "#1E1B4B",
    price: "#C8231B",
    shadow: "#0B0A1F",
  },
} as const;

export const BRAND_FONT_NAMES = {
  corp: "CorpLogoV3",
  kiwami: "GenEiKiwamiGo",
  makinas: "Makinas4Flat",
  yusei: "Yusei Magic",
  barlow: "Barlow Condensed",
  oswald: "Oswald",
  anton: "Anton",
} as const;

export type BrandNumberFont = "Barlow Condensed" | "Oswald" | "Anton";
export type BrandAccentFont = "GenEiKiwamiGo" | "Makinas4Flat" | "Yusei Magic";

export type BrandFontDescriptor = {
  name: string;
  data: ArrayBuffer;
  weight: 400;
  style: "normal";
};

const LOCAL_FONTS_DIR = join(__dirname, "assets", "fonts");

const NUMBER_WGHT: Record<BrandNumberFont, number> = {
  "Barlow Condensed": 800,
  Oswald: 700,
  Anton: 400,
};

const googleFontCache = new Map<string, Promise<BrandFontDescriptor>>();

/** ローカルフォント（longform/assets/fonts/ 配下）を Satori 用 ArrayBuffer で読み込む */
export function loadLocalThumbFont(name: string, fileName: string): BrandFontDescriptor {
  const filePath = join(LOCAL_FONTS_DIR, fileName);
  if (!existsSync(filePath)) {
    throw new Error(
      `ローカルフォントが見つかりません: ${filePath}\nlongform/assets/fonts/README.txt の配布元から配置してください。`
    );
  }
  const buf = readFileSync(filePath);
  const data = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return { name, data, weight: 400, style: "normal" };
}

/** Google Fonts から指定文字列だけのサブセット TTF/OTF を取得する（最大3回リトライ） */
export async function fetchGoogleSubsetFont(
  family: string,
  wght: number,
  text: string
): Promise<BrandFontDescriptor> {
  const uniq = Array.from(new Set(Array.from(text))).join("");
  const key = `${family}:${wght}:${uniq}`;
  let pending = googleFontCache.get(key);
  if (!pending) {
    pending = (async () => {
      const url = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${wght}&text=${encodeURIComponent(uniq)}`;
      for (let attempt = 1; ; attempt++) {
        try {
          const cssRes = await fetch(url);
          if (!cssRes.ok) throw new Error(`HTTP ${cssRes.status} (${family}:${wght})`);
          const css = await cssRes.text();
          const match =
            css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/) ||
            css.match(/src: url\((.+?)\)/);
          if (!match) throw new Error(`フォントURLが見つかりません (${family}:${wght})`);
          const binRes = await fetch(match[1]);
          if (!binRes.ok) throw new Error(`フォント取得失敗 HTTP ${binRes.status} (${family}:${wght})`);
          return {
            name: family,
            data: await binRes.arrayBuffer(),
            weight: 400 as const,
            style: "normal" as const,
          };
        } catch (err) {
          if (attempt >= 3) throw err;
          await new Promise((r) => setTimeout(r, 1200 * attempt));
        }
      }
    })();
    pending.catch(() => googleFontCache.delete(key));
    googleFontCache.set(key, pending);
  }
  return pending;
}

/**
 * サムネ生成用のフォント一式をロードする。
 * 必ず CorpLogoV3 を含め、numbers（既定 Barlow Condensed）と accents を並列取得する。
 */
export async function loadBrandThumbFonts(opts: {
  text: string;
  numbers?: BrandNumberFont[];
  accents?: BrandAccentFont[];
}): Promise<BrandFontDescriptor[]> {
  const numbers = opts.numbers ?? ["Barlow Condensed"];
  const accents = opts.accents ?? [];
  const tasks: Promise<BrandFontDescriptor>[] = [
    Promise.resolve(loadLocalThumbFont(BRAND_FONT_NAMES.corp, "Corporate-Logo-Bold-ver3.otf")),
  ];

  for (const numFont of numbers) {
    tasks.push(fetchGoogleSubsetFont(numFont, NUMBER_WGHT[numFont], opts.text));
  }

  for (const accent of accents) {
    if (accent === "GenEiKiwamiGo") {
      tasks.push(Promise.resolve(loadLocalThumbFont(BRAND_FONT_NAMES.kiwami, "GenEiKiwamiGo.ttf")));
    } else if (accent === "Makinas4Flat") {
      tasks.push(Promise.resolve(loadLocalThumbFont(BRAND_FONT_NAMES.makinas, "Makinas-4-Flat.otf")));
    } else if (accent === "Yusei Magic") {
      tasks.push(fetchGoogleSubsetFont("Yusei Magic", 400, opts.text));
    }
  }

  return Promise.all(tasks);
}

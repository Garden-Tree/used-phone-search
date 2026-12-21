/**
 * 横動画 2026-12-23-iphone-screen-crack のサムネ3案（要素1点だけ変える A/B）。
 *   SC1: 数字比較（白 12の画面修理／黄 4.6万円／白札に赤 本体は3.6万円）
 *   SC2: 問い（白 iPhone12／黄 直す？買い替え？／白札に赤 修理4.6万円）
 *   SC3: 結論（白 12は売って／黄 13に乗り換え／白札に赤 差 約2,300円）
 *   実行: NODE_PATH=$(pwd)/node_modules npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-screencrack.tsx [--check <dir>]
 * 写真: iPhone 12 背面（Thai Nguyen / Unsplash License）。assets/12buy-layers/12b-big.png を再利用（assets/stock-photo/SOURCES.md 参照）。
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import { notoSansJp } from "@/lib/ogFont";

const W = 1280, H = 720, EDGE = 60;
const RED = "#E11D1D", YELLOW = "#FFE100", BLACK = "#0B0B0F", WHITE = "#FFFFFF", GREEN = "#0F766E";
const ARGV = process.argv.slice(2);
const CHECK = ARGV[0] === "--check";
const DIR = "2026-12-23-iphone-screen-crack";
const OUTC = (c: string) => (CHECK && (c === BLACK || c === WHITE) ? "#808080" : c);
const DARK = "radial-gradient(circle at 74% 100%, #3A4260 0%, #161B2C 42%, #06070B 100%)";

function Layer({ name }: { name: string }) {
  if (CHECK) return null;
  const buf = readFileSync(join(__dirname, "assets", "12buy-layers", `${name}.png`));
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`data:image/png;base64,${buf.toString("base64")}`} width={W} height={H} alt="" style={{ position: "absolute", left: 0, top: 0 }} />;
}
function Outlined({ text, size, color, w, spacing = -4, edge = BLACK }: { text: string; size: number; color: string; w: number; spacing?: number; edge?: string }) {
  const base = { display: "flex", fontSize: size, fontWeight: 900, letterSpacing: spacing, lineHeight: 1, whiteSpace: "nowrap" } as const;
  return (
    <div style={{ display: "flex", position: "relative" }}>
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return <div key={i} style={{ ...base, position: "absolute", left: Math.round(Math.cos(a) * w), top: Math.round(Math.sin(a) * w), color: OUTC(edge) }}>{text}</div>;
      })}
      <div style={{ ...base, position: "relative", color }}>{text}</div>
    </div>
  );
}
const T = ({ x, y, children }: { x: number; y: number; children: ReactNode }) => <div style={{ position: "absolute", left: x, top: y, display: "flex" }}>{children}</div>;
const Plain = ({ text, size, color, spacing = -3 }: { text: string; size: number; color: string; spacing?: number }) => (
  <div style={{ display: "flex", fontSize: size, fontWeight: 900, color, letterSpacing: spacing, lineHeight: 1, whiteSpace: "nowrap" }}>{text}</div>
);
const Tag = ({ x, y, text, size, color, bg = WHITE, pad = 20, spacing = -5 }: { x: number; y: number; text: string; size: number; color: string; bg?: string; pad?: number; spacing?: number }) => (
  <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", height: Math.round(size * 1.28), padding: `0 ${pad}px`, background: CHECK ? "#000000" : bg, ...(CHECK ? {} : { boxShadow: "5px 5px 0 rgba(0,0,0,0.6)" }) }}>
    <Plain text={text} size={size} color={color} spacing={spacing} />
  </div>
);
const Frame = ({ bg, children }: { bg: string; children: ReactNode }) => (
  <div style={{ width: W, height: H, display: "flex", position: "relative", background: CHECK ? "#000000" : bg, fontFamily: "Noto Sans JP", overflow: "hidden" }}>{children}</div>
);

const P = <Layer name="12b-big" />;
const dark = DARK;

// SC1: 数字比較
const sc1 = (
  <Frame bg={dark}>
    {P}
    <T x={EDGE + 6} y={50}><Outlined text="12の画面修理" size={124} color={WHITE} w={7} spacing={-5} /></T>
    <T x={EDGE + 6} y={190}><Outlined text="4.6万円" size={230} color={YELLOW} w={11} spacing={-10} /></T>
    <Tag x={EDGE} y={470} text="本体は3.6万円" size={118} color={RED} pad={24} spacing={-6} />
  </Frame>
);
// SC2: 問い
const sc2 = (
  <Frame bg={dark}>
    {P}
    <T x={EDGE + 6} y={40}><Outlined text="iPhone12" size={116} color={WHITE} w={7} spacing={-4} /></T>
    <T x={EDGE + 8} y={165}><Outlined text="直す？" size={168} color={YELLOW} w={10} spacing={-8} /></T>
    <T x={EDGE + 8} y={335}><Outlined text="買い替え？" size={168} color={YELLOW} w={10} spacing={-10} /></T>
    <Tag x={EDGE} y={508} text="修理4.6万円" size={112} color={RED} pad={24} spacing={-6} />
  </Frame>
);
// SC3: 結論
const sc3 = (
  <Frame bg={dark}>
    {P}
    <T x={EDGE + 6} y={50}><Outlined text="12は売って" size={140} color={WHITE} w={7} spacing={-5} /></T>
    <T x={EDGE + 8} y={215}><Outlined text="13に乗り換え" size={160} color={YELLOW} w={10} spacing={-9} /></T>
    <Tag x={EDGE} y={450} text="差 約2,300円" size={120} color={RED} pad={24} spacing={-6} />
  </Frame>
);

(async () => {
  const fonts = await notoSansJp(readFileSync(__filename, "utf8"));
  const plans: [string, ReactNode][] = [["SC1", sc1], ["SC2", sc2], ["SC3", sc3]];
  const checkDir = CHECK ? ARGV[1] : "";
  if (CHECK) mkdirSync(checkDir, { recursive: true });
  for (const [name, node] of plans) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    const out = CHECK ? join(checkDir, `${name}.png`) : join(__dirname, DIR, `thumb-${name}.png`);
    writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    console.log(out);
  }
})();

/**
 * 横動画 2026-12-23-iphone-screen-crack のサムネ案（12/22 作り直し。機種を12に絞らず「iPhone 画面修理」で見せる・写真は割れた画面）。
 *   SC4: 問い（iPhone画面修理／直す？買い替え？／修理4.6万円）
 *   SC5: 発見（iPhone画面割れ／直すと損／5機種ある）
 *   SC6: 2択（iPhone画面割れ／修理 or 買い替え）
 *   SC7: 金額（iPhone画面修理／4.6万円／買い替えがオトク？）
 *   実行: NODE_PATH=$(pwd)/node_modules npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-screencrack.tsx [--check <dir>]
 * 写真: 割れた画面（Fotografia Lui Vlad / Unsplash License）。切り抜きと層は thumb-screencrack-prep.py
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import { notoSansJp } from "@/lib/ogFont";

const W = 1280, H = 720, EDGE = 60;
const RED = "#E11D1D", YELLOW = "#FFE100", BLACK = "#0B0B0F", WHITE = "#FFFFFF";
const ARGV = process.argv.slice(2);
const CHECK = ARGV[0] === "--check";
const DIR = "2026-12-23-iphone-screen-crack";
const OUTC = (c: string) => (CHECK && (c === BLACK || c === WHITE) ? "#808080" : c);
const DARK = "radial-gradient(circle at 74% 100%, #3A4260 0%, #161B2C 42%, #06070B 100%)";

function Layer({ name }: { name: string }) {
  if (CHECK) return null;
  const buf = readFileSync(join(__dirname, "assets", "screencrack-layers", `${name}.png`));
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

const BIG = <Layer name="sc-big" />;
const dark = DARK;
const Box = ({ x, y, text, size, bg, color, w }: { x: number; y: number; text: string; size: number; bg: string; color: string; w?: number }) => (
  <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", justifyContent: "center", height: Math.round(size * 1.24), ...(w ? { width: w } : { padding: "0 24px" }), background: CHECK ? "#000000" : bg }}>
    <Plain text={text} size={size} color={color} spacing={-6} />
  </div>
);

const sc4 = (
  <Frame bg={dark}>
    {BIG}
    <T x={EDGE + 6} y={56}><Outlined text="iPhone画面修理" size={112} color={WHITE} w={8} spacing={-6} /></T>
    <T x={EDGE + 8} y={186}><Outlined text="直す？" size={156} color={YELLOW} w={11} spacing={-8} /></T>
    <T x={EDGE + 8} y={340}><Outlined text="買い替え？" size={156} color={YELLOW} w={11} spacing={-10} /></T>
    <Tag x={EDGE} y={520} text="修理4.6万円" size={106} color={RED} pad={24} spacing={-6} />
  </Frame>
);
const sc5 = (
  <Frame bg={dark}>
    {BIG}
    <T x={EDGE + 6} y={60}><Outlined text="iPhone画面割れ" size={112} color={WHITE} w={8} spacing={-6} /></T>
    <T x={EDGE + 4} y={214}><Outlined text="直すと損" size={216} color={YELLOW} w={12} spacing={-12} /></T>
    <Tag x={EDGE} y={494} text="5機種ある" size={128} color={RED} pad={28} spacing={-6} />
  </Frame>
);
const sc6 = (
  <Frame bg={dark}>
    {BIG}
    <T x={EDGE + 6} y={60}><Outlined text="iPhone画面割れ" size={112} color={WHITE} w={8} spacing={-6} /></T>
    <Box x={EDGE} y={214} text="修理" size={168} bg={WHITE} color={BLACK} w={420} />
    <T x={EDGE + 450} y={260}><Outlined text="or" size={112} color={WHITE} w={8} spacing={-4} /></T>
    <Box x={EDGE} y={444} text="買い替え" size={168} bg={RED} color={WHITE} w={720} />
  </Frame>
);
const sc7 = (
  <Frame bg={dark}>
    {BIG}
    <T x={EDGE + 6} y={60}><Outlined text="iPhone画面修理" size={112} color={WHITE} w={8} spacing={-6} /></T>
    <T x={EDGE + 4} y={206}><Outlined text="4.6万円" size={228} color={YELLOW} w={12} spacing={-12} /></T>
    <Tag x={EDGE} y={500} text="買い替えがオトク？" size={104} color={RED} pad={22} spacing={-10} />
  </Frame>
);

(async () => {
  const fonts = await notoSansJp(readFileSync(__filename, "utf8"));
  const plans: [string, ReactNode][] = [["SC4", sc4], ["SC5", sc5], ["SC6", sc6], ["SC7", sc7]];
  const checkDir = CHECK ? ARGV[1] : "";
  if (CHECK) mkdirSync(checkDir, { recursive: true });
  for (const [name, node] of plans) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    const out = CHECK ? join(checkDir, `${name}.png`) : join(__dirname, DIR, `thumb-${name}.png`);
    writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    console.log(out);
  }
})();

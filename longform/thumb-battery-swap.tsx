/**
 * 横動画 2026-12-16-iphone-battery-swap のサムネ3案（テイスト違い A/B）。
 *   伝えること（3案共通）: iPhone 電池交換は全機種いくら？交換すると損する5機種
 *   BS1: 基準の紺グラデ型（白 iPhone 電池交換／黄 全機種いくら？／白札に赤 損する5機種＋右に iPhone 13）
 *   BS2: 黄背景＋大きな iPhone 13＋右下ずんだもん驚き顔（黒・赤に白ふち／黒札に黄 損する5機種）
 *   BS3: 濃い赤背景＋2段帯カード（公式料金 1.2〜1.7万／交換すると損 5機種）＋右に iPhone 13
 *   実行:
 *     $env:NODE_PATH=(Resolve-Path .\node_modules).Path; npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-battery-swap.tsx [--check <dir>]
 * 写真: iPhone 13 for Tora — Tatsuo Yamashita / CC BY 2.0 / Wikimedia Commons。ずんだもん立ち絵：坂本アヒル様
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
const DIR = "2026-12-16-iphone-battery-swap";
const OUTC = (c: string) => (CHECK && (c === BLACK || c === WHITE) ? "#808080" : c);
const DARK = "radial-gradient(circle at 74% 100%, #3A4260 0%, #161B2C 42%, #06070B 100%)";

function Layer({ name }: { name: string }) {
  if (CHECK) return null;
  const buf = readFileSync(join(__dirname, "assets", "yearend-layers", `${name}.png`));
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

// BS1: 基準の紺グラデ型
const bs1 = (
  <Frame bg={DARK}>
    <Layer name="13k-big" />
    <T x={EDGE + 6} y={62}><Outlined text="iPhone 電池交換" size={120} color={WHITE} w={7} spacing={-7} /></T>
    <T x={EDGE + 8} y={236}><Outlined text="全機種いくら？" size={146} color={YELLOW} w={10} spacing={-11} /></T>
    <Tag x={EDGE} y={470} text="損する5機種" size={138} color={RED} pad={22} spacing={-6} />
  </Frame>
);

// BS2: 黄背景＋大きな iPhone 13＋右下ずんだもん驚き顔
const bs2 = (
  <Frame bg={YELLOW}>
    <Layer name="zun-phone2" />
    <T x={EDGE + 6} y={62}><Outlined text="iPhone 電池交換" size={120} color={BLACK} w={8} spacing={-7} edge={WHITE} /></T>
    <T x={EDGE + 8} y={236}><Outlined text="全機種いくら？" size={146} color={RED} w={11} spacing={-11} edge={WHITE} /></T>
    <Tag x={EDGE} y={470} text="損する5機種" size={138} color={YELLOW} bg={BLACK} pad={22} spacing={-6} />
  </Frame>
);

// BS3: 濃い赤背景＋2段帯カード＋右に iPhone 13
const Bar = ({ y, bg, label, value, labelSize = 80, valSize = 112 }: { y: number; bg: string; label: string; value: string; labelSize?: number; valSize?: number }) => (
  <div style={{ position: "absolute", left: EDGE, top: y, width: 890, height: 204, display: "flex", alignItems: "center", paddingLeft: 32, paddingRight: 34, background: CHECK ? "#000000" : bg, borderRadius: 24, ...(CHECK ? {} : { boxShadow: "6px 6px 0 rgba(0,0,0,0.45)" }) }}>
    <div style={{ display: "flex", flexShrink: 0 }}><Plain text={label} size={labelSize} color={CHECK ? WHITE : BLACK} spacing={-5} /></div>
    <div style={{ display: "flex", flexGrow: 1, justifyContent: "flex-end" }}><Plain text={value} size={valSize} color={RED} spacing={-7} /></div>
  </div>
);
const bs3 = (
  <Frame bg="radial-gradient(circle at 85% 50%, #9A1820 0%, #5A0A10 55%, #2A0408 100%)">
    <Layer name="card-phone" />
    <T x={EDGE + 4} y={60}><Plain text="iPhone 電池交換" size={120} color={WHITE} spacing={-7} /></T>
    <Bar y={214} bg={WHITE} label="公式料金" value="1.2〜1.7万" labelSize={76} valSize={100} />
    <Bar y={446} bg={YELLOW} label="交換すると損" value="5機種" labelSize={78} valSize={132} />
  </Frame>
);

(async () => {
  const fonts = await notoSansJp(readFileSync(__filename, "utf8"));
  const plans: [string, ReactNode][] = [["BS1", bs1], ["BS2", bs2], ["BS3", bs3]];
  const checkDir = CHECK ? ARGV[1] : "";
  if (CHECK) mkdirSync(checkDir, { recursive: true });
  for (const [name, node] of plans) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    const out = CHECK ? join(checkDir, `${name}.png`) : join(__dirname, DIR, `thumb-${name}.png`);
    writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    console.log(out);
  }
})();

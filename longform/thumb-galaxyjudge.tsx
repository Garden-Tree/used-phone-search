/**
 * 横動画 2026-12-21-galaxy-judge のサムネ3案（テイスト違い A/B）。
 *   ベース: thumb-cheap-android.tsx（CTR 8.0% / 黄 CA2 43.4% 勝ち型）
 *   GJ1: 基準の紺グラデ型（白 中古Galaxy／黄 買っていい3台／白札に赤 やめとけ3台＋右に S24 Ultra）
 *   GJ2: 黄背景＋S24 Ultra＋右下ずんだもん驚き顔（黒・赤に白ふち／黒札に黄 やめとけ3台）
 *   GJ3: 濃い赤背景＋✓/× 2段帯カード（✓買っていい 3台／×やめとけ 3台）＋右に S24 Ultra
 *   実行:
 *     $env:NODE_PATH=(Resolve-Path .\node_modules).Path; npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-galaxyjudge.tsx [--check <dir>]
 * 写真: Galaxy S24 series — 可恩Ke En / CC BY 3.0 / Wikimedia Commons。ずんだもん立ち絵：坂本アヒル様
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
const DIR = "2026-12-21-galaxy-judge";
const OUTC = (c: string) => (CHECK && (c === BLACK || c === WHITE) ? "#808080" : c);
const DARK = "radial-gradient(circle at 74% 100%, #3A4260 0%, #161B2C 42%, #06070B 100%)";

function Layer({ name }: { name: string }) {
  if (CHECK) return null;
  const buf = readFileSync(join(__dirname, "assets", "galaxyjudge-layers", `${name}.png`));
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

// GJ1: 基準の紺グラデ型
const gj1 = (
  <Frame bg={DARK}>
    <Layer name="gj-big" />
    <T x={EDGE + 6} y={60}><Outlined text="中古Galaxy" size={152} color={WHITE} w={7} spacing={-5} /></T>
    <T x={EDGE + 8} y={240}><Outlined text="買っていい3台" size={152} color={YELLOW} w={10} spacing={-10} /></T>
    <Tag x={EDGE} y={470} text="やめとけ3台" size={138} color={RED} pad={24} spacing={-6} />
  </Frame>
);

// GJ2: 黄背景＋S24 Ultra＋右下ずんだもん驚き顔
const gj2 = (
  <Frame bg={YELLOW}>
    <Layer name="gj-zun" />
    <T x={EDGE + 6} y={60}><Outlined text="中古Galaxy" size={152} color={BLACK} w={8} spacing={-5} edge={WHITE} /></T>
    <T x={EDGE + 8} y={240}><Outlined text="買っていい3台" size={152} color={RED} w={11} spacing={-10} edge={WHITE} /></T>
    <Tag x={EDGE} y={470} text="やめとけ3台" size={138} color={YELLOW} bg={BLACK} pad={24} spacing={-6} />
  </Frame>
);

// GJ3: 濃い赤背景＋✓/× 2段帯カード＋右に大きめ S24 Ultra
const Bar = ({ y, bg, mark, markBg, label, value, valColor }: { y: number; bg: string; mark: string; markBg: string; label: string; value: string; valColor: string }) => (
  <div style={{ position: "absolute", left: EDGE, top: y, width: 840, height: 180, display: "flex", alignItems: "center", paddingLeft: 20, paddingRight: 22, background: CHECK ? "#000000" : bg, borderRadius: 22, ...(CHECK ? {} : { boxShadow: "6px 6px 0 rgba(0,0,0,0.45)" }) }}>
    <div style={{ display: "flex", width: 96, height: 96, flexShrink: 0, borderRadius: 999, background: CHECK ? "#000000" : markBg, color: WHITE, fontSize: 64, fontWeight: 900, alignItems: "center", justifyContent: "center", marginRight: 16 }}>{mark}</div>
    <div style={{ display: "flex", flexShrink: 0 }}><Plain text={label} size={98} color={CHECK ? WHITE : BLACK} spacing={-8} /></div>
    <div style={{ display: "flex", flexGrow: 1, justifyContent: "flex-end" }}><Plain text={value} size={138} color={valColor} spacing={-8} /></div>
  </div>
);
const gj3 = (
  <Frame bg="radial-gradient(circle at 85% 50%, #9A1820 0%, #5A0A10 55%, #2A0408 100%)">
    <Layer name="gj-card" />
    <T x={EDGE + 4} y={42}><Plain text="中古Galaxy" size={164} color={WHITE} spacing={-6} /></T>
    <Bar y={252} bg={WHITE} mark="✓" markBg={GREEN} label="買っていい" value="3台" valColor={GREEN} />
    <Bar y={454} bg={YELLOW} mark="×" markBg={RED} label="やめとけ" value="3台" valColor={RED} />
  </Frame>
);

(async () => {
  const fonts = await notoSansJp(readFileSync(__filename, "utf8"));
  const plans: [string, ReactNode][] = [["GJ1", gj1], ["GJ2", gj2], ["GJ3", gj3]];
  const checkDir = CHECK ? ARGV[1] : "";
  if (CHECK) mkdirSync(checkDir, { recursive: true });
  for (const [name, node] of plans) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    const out = CHECK ? join(checkDir, `${name}.png`) : join(__dirname, DIR, `thumb-${name}.png`);
    writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    console.log(out);
  }
})();

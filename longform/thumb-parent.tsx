/**
 * 横動画 2026-12-19-parent-iphone のサムネ3案（テイスト違い A/B）。層は python longform/thumb-parent-prep.py で作る。
 *   伝えること（3案共通）: 親に買う中古iPhone。迷ったら14・保証1年の店で5.3万円から・SE2は避ける
 *   PA1: 基準の紺グラデ型（白 親に買う／黄 中古iPhone／白札に赤 正解は3台＋右に iPhone 14）
 *   PA2: 黄背景＋iPhone 14＋右下ずんだもん驚き顔（黒・赤に白ふち／黒札に黄 SE2は避けて）
 *   PA3: 濃い赤背景＋2段帯カード（迷ったら iPhone 14／保証1年で 5.3万円）＋右に iPhone 14
 *   実行: npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-parent.tsx [--check <dir>]
 * 写真: IPhone 14 - 3.jpg — KKPCW（Kyu3）/ CC BY-SA 4.0 / Wikimedia Commons。ずんだもん立ち絵：坂本アヒル様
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
const DIR = "2026-12-19-parent-iphone";
const OUTC = (c: string) => (CHECK && (c === BLACK || c === WHITE) ? "#808080" : c);
const DARK = "radial-gradient(circle at 74% 100%, #3A4260 0%, #161B2C 42%, #06070B 100%)";

function Layer({ name }: { name: string }) {
  if (CHECK) return null;
  const buf = readFileSync(join(__dirname, "assets", "parent-layers", `${name}.png`));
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

// PA3 の帯カード
const Bar = ({ y, bg, label, value, labelSize = 80, valSize = 112 }: { y: number; bg: string; label: string; value: string; labelSize?: number; valSize?: number }) => (
  <div style={{ position: "absolute", left: EDGE, top: y, width: 890, height: 204, display: "flex", alignItems: "center", paddingLeft: 32, paddingRight: 34, background: CHECK ? "#000000" : bg, borderRadius: 24, ...(CHECK ? {} : { boxShadow: "6px 6px 0 rgba(0,0,0,0.45)" }) }}>
    <div style={{ display: "flex", flexShrink: 0 }}><Plain text={label} size={labelSize} color={CHECK ? WHITE : BLACK} spacing={-5} /></div>
    <div style={{ display: "flex", flexGrow: 1, justifyContent: "flex-end" }}><Plain text={value} size={valSize} color={RED} spacing={-7} /></div>
  </div>
);

const pa1 = (
  <Frame bg={DARK}>
    <Layer name="p-big" />
    <T x={EDGE + 6} y={58}><Outlined text="親に買う" size={156} color={WHITE} w={8} spacing={-6} /></T>
    <T x={EDGE + 6} y={250}><Outlined text="中古iPhone" size={180} color={YELLOW} w={11} spacing={-9} /></T>
    <Tag x={EDGE} y={478} text="正解は3台" size={140} color={RED} pad={24} spacing={-6} />
  </Frame>
);
const pa2 = (
  <Frame bg={YELLOW}>
    <Layer name="p-zun" />
    <T x={EDGE + 10} y={58}><Outlined text="親に買う" size={156} color={BLACK} w={9} spacing={-6} edge={WHITE} /></T>
    <T x={EDGE + 10} y={250}><Outlined text="中古iPhone" size={180} color={RED} w={12} spacing={-9} edge={WHITE} /></T>
    <Tag x={EDGE} y={478} text="SE2は避けて" size={128} color={YELLOW} bg={BLACK} pad={24} spacing={-6} />
  </Frame>
);
const pa3 = (
  <Frame bg="radial-gradient(circle at 85% 50%, #9A1820 0%, #5A0A10 55%, #2A0408 100%)">
    <Layer name="p-card" />
    <T x={EDGE + 4} y={58}><Plain text="親に買う中古iPhone" size={112} color={WHITE} spacing={-6} /></T>
    <Bar y={214} bg={WHITE} label="迷ったら" value="iPhone 14" labelSize={80} valSize={112} />
    <Bar y={446} bg={YELLOW} label="保証1年で" value="5.3万円" labelSize={80} valSize={132} />
  </Frame>
);

(async () => {
  const fonts = await notoSansJp(readFileSync(__filename, "utf8"));
  const plans: [string, ReactNode][] = [["PA1", pa1], ["PA2", pa2], ["PA3", pa3]];
  const checkDir = CHECK ? ARGV[1] : "";
  if (CHECK) mkdirSync(checkDir, { recursive: true });
  for (const [name, node] of plans) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    const out = CHECK ? join(checkDir, `${name}.png`) : join(__dirname, DIR, `thumb-${name}.png`);
    writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    console.log(out);
  }
})();

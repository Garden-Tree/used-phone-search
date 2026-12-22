/**
 * 横動画 2026-12-26-se-switch のサムネ3案（テイスト違い A/B・12/22）。
 *   伝えること（3案共通）: iPhone SE から替えると、ホームボタンがなくなって何が変わる？
 *   S1: 紺の型（問い）／S2: 黄＋ずんだもん（ボタンがない！）／S3: 赤＋SE2 と SE3 で答えが違う2択のカード
 *   実行: NODE_PATH=$(pwd -W)/node_modules npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-seswitch.tsx
 *   写真と層は thumb-seswitch-prep.py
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
const DIR = "2026-12-26-se-switch";
const OUTC = (c: string) => (CHECK && (c === BLACK || c === WHITE) ? "#808080" : c);
const DARK = "radial-gradient(circle at 74% 100%, #3A4260 0%, #161B2C 42%, #06070B 100%)";

function Layer({ name }: { name: string }) {
  if (CHECK) return null;
  const buf = readFileSync(join(__dirname, "assets", "seswitch-layers", `${name}.png`));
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

const s1 = (
  <Frame bg={DARK}>
    <Layer name="s1" />
    <T x={EDGE + 6} y={56}><Outlined text="iPhone SEから" size={116} color={WHITE} w={8} spacing={-6} /></T>
    <T x={EDGE + 8} y={186}><Outlined text="替えると" size={164} color={YELLOW} w={11} spacing={-8} /></T>
    <T x={EDGE + 8} y={356}><Outlined text="困る3つ" size={164} color={YELLOW} w={11} spacing={-10} /></T>
    <Tag x={EDGE} y={546} text="ボタンが消える" size={104} color={RED} pad={22} spacing={-6} />
  </Frame>
);
const s2 = (
  <Frame bg={YELLOW}>
    <Layer name="s2" />
    <T x={EDGE + 6} y={54}><Outlined text="iPhone SEの次" size={112} color={BLACK} w={8} spacing={-6} edge={WHITE} /></T>
    <T x={EDGE + 6} y={204}><Outlined text="ホームボタン" size={138} color={RED} w={10} spacing={-10} edge={WHITE} /></T>
    <T x={EDGE + 8} y={358}><Outlined text="がない！？" size={164} color={RED} w={11} spacing={-10} edge={WHITE} /></T>
    <Tag x={EDGE} y={546} text="困る3つと答え" size={106} color={YELLOW} bg={BLACK} pad={22} spacing={-7} />
  </Frame>
);
const Bar = ({ y, bg, label, value, valColor }: { y: number; bg: string; label: string; value: string; valColor: string }) => (
  <div style={{ position: "absolute", left: EDGE, top: y, width: 880, height: 196, display: "flex", alignItems: "center", paddingLeft: 28, paddingRight: 26, background: CHECK ? "#000000" : bg, borderRadius: 22, ...(CHECK ? {} : { boxShadow: "6px 6px 0 rgba(0,0,0,0.45)" }) }}>
    <div style={{ display: "flex", flexShrink: 0 }}><Plain text={label} size={104} color={CHECK ? WHITE : BLACK} spacing={-7} /></div>
    <div style={{ display: "flex", flexGrow: 1, justifyContent: "flex-end" }}><Plain text={value} size={144} color={valColor} spacing={-10} /></div>
  </div>
);
const s3 = (
  <Frame bg="radial-gradient(circle at 85% 50%, #9A1820 0%, #5A0A10 55%, #2A0408 100%)">
    <Layer name="s3" />
    <T x={EDGE + 4} y={56}><Outlined text="SEの次は13でいい？" size={104} color={WHITE} w={7} spacing={-8} /></T>
    <Bar y={214} bg={WHITE} label="SE2なら" value="アリ" valColor={BLACK} />
    <Bar y={438} bg={YELLOW} label="SE3なら" value="待って" valColor={RED} />
  </Frame>
);

(async () => {
  const fonts = await notoSansJp(readFileSync(__filename, "utf8"));
  const plans: [string, ReactNode][] = [["S1", s1], ["S2", s2], ["S3", s3]];
  const checkDir = CHECK ? ARGV[1] : "";
  if (CHECK) mkdirSync(checkDir, { recursive: true });
  for (const [name, node] of plans) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    const out = CHECK ? join(checkDir, `${name}.png`) : join(__dirname, DIR, `thumb-${name}.png`);
    writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    console.log(out);
  }
})();

/**
 * 横動画 2026-12-28-buy-2027 のサムネ3案（テイスト違い A/B・12/25）。
 *   伝えること（3案共通）: 中古iPhoneは待つと下がるのか
 *   W1: 紺の型（問い＋下がった額）／W2: 黄＋ずんだもん（待つと損する機種）／W3: 赤＋13 と 17 Pro Max の2択カード（3か月の値動き）
 *   数字は data-query.log（12/25）: 13 +59円・17 Pro Max −25,200円
 *   実行: NODE_PATH=$(pwd -W)/node_modules npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-buy2027.tsx
 *   写真と層は thumb-buy2027-prep.py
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
const DIR = "2026-12-28-buy-2027";
const OUTC = (c: string) => (CHECK && (c === BLACK || c === WHITE) ? "#808080" : c);
const DARK = "radial-gradient(circle at 74% 100%, #3A4260 0%, #161B2C 42%, #06070B 100%)";

function Layer({ name }: { name: string }) {
  if (CHECK) return null;
  const buf = readFileSync(join(__dirname, "assets", "buy2027-layers", `${name}.png`));
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`data:image/png;base64,${buf.toString("base64")}`} width={W} height={H} alt="" style={{ position: "absolute", left: 0, top: 0 }} />;
}
function SmoothOutline({
  text,
  size,
  color,
  edge,
  w,
  spacing = -4,
  shadow = "0px 10px 20px rgba(0,0,0,0.72)",
}: {
  text: string;
  size: number;
  color: string;
  edge: string;
  w: number;
  spacing?: number;
  shadow?: string;
}) {
  const base = { display: "flex", fontSize: size, fontWeight: 900, letterSpacing: spacing, lineHeight: 1, whiteSpace: "nowrap" } as const;
  return (
    <div style={{ display: "flex", position: "relative" }}>
      {/* 一番外側は縁取りではなく柔らかいドロップシャドー（縁取り外周8方向から外へ滲ませる） */}
      {!CHECK && Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const dx = Math.round(Math.cos(a) * w * 10) / 10;
        const dy = Math.round(Math.sin(a) * w * 10) / 10;
        return (
          <div
            key={`s${i}`}
            style={{
              ...base,
              position: "absolute",
              left: dx,
              top: dy,
              color: OUTC(edge),
              textShadow: shadow,
            }}
          >
            {text}
          </div>
        );
      })}
      {/* 36点サンプリングでジャギーを抑えた滑らかな縁取り */}
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2;
        const dx = Math.round(Math.cos(a) * w * 10) / 10;
        const dy = Math.round(Math.sin(a) * w * 10) / 10;
        return <div key={i} style={{ ...base, position: "absolute", left: dx, top: dy, color: OUTC(edge) }}>{text}</div>;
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

const GLOW = "0px 0px 18px rgba(255,255,255,0.58), 0px 4px 14px rgba(255,255,255,0.45)";
const SOFT = "0px 0px 12px rgba(0,0,0,0.28), 0px 6px 14px rgba(0,0,0,0.28)";
const w1 = (
  <Frame bg={DARK}>
    <Layer name="w1" />
    <T x={EDGE + 6} y={50}><SmoothOutline text="中古iPhone" size={124} color={WHITE} edge={BLACK} w={9} spacing={-6} shadow={GLOW} /></T>
    <T x={EDGE + 6} y={174}><SmoothOutline text="待つと" size={176} color={YELLOW} edge={BLACK} w={11} spacing={-8} shadow={GLOW} /></T>
    <T x={EDGE + 6} y={342}><SmoothOutline text="下がる？" size={176} color={YELLOW} edge={BLACK} w={11} spacing={-8} shadow={GLOW} /></T>
    <Tag x={EDGE} y={546} text="3か月−2.5万円" size={108} color={RED} pad={22} spacing={-6} />
  </Frame>
);
const w2 = (
  <Frame bg={YELLOW}>
    <Layer name="w2" />
    <T x={EDGE + 6} y={50}><SmoothOutline text="中古iPhone" size={124} color={BLACK} edge={WHITE} w={9} spacing={-6} shadow={SOFT} /></T>
    <T x={EDGE + 6} y={174}><SmoothOutline text="待つと" size={176} color={RED} edge={WHITE} w={11} spacing={-8} shadow={SOFT} /></T>
    <T x={EDGE + 6} y={342}><SmoothOutline text="下がる？" size={176} color={RED} edge={WHITE} w={11} spacing={-8} shadow={SOFT} /></T>
    <Tag x={EDGE} y={546} text="13は待つと損" size={112} color={YELLOW} bg={BLACK} pad={24} spacing={-6} />
  </Frame>
);
const Bar = ({ y, bg, label, value, valColor }: { y: number; bg: string; label: string; value: string; valColor: string }) => (
  <div style={{ position: "absolute", left: EDGE, top: y, width: 910, height: 196, display: "flex", alignItems: "center", paddingLeft: 26, paddingRight: 30, background: CHECK ? "#000000" : bg, borderRadius: 22, ...(CHECK ? {} : { boxShadow: "6px 6px 0 rgba(0,0,0,0.45)" }) }}>
    <div style={{ display: "flex", flexShrink: 0 }}><Plain text={label} size={104} color={CHECK ? WHITE : BLACK} spacing={-7} /></div>
    <div style={{ display: "flex", flexGrow: 1, justifyContent: "flex-end" }}><Plain text={value} size={108} color={valColor} spacing={-8} /></div>
  </div>
);
const w3 = (
  <Frame bg="radial-gradient(circle at 85% 50%, #9A1820 0%, #5A0A10 55%, #2A0408 100%)">
    <Layer name="w3" />
    <T x={EDGE + 4} y={56}><SmoothOutline text="3か月待った結果" size={120} color={WHITE} edge={BLACK} w={8} spacing={-6} /></T>
    <Bar y={214} bg={WHITE} label="iPhone 13" value="同じ" valColor={BLACK} />
    <Bar y={438} bg={YELLOW} label="17 Pro Max" value="−2.5万" valColor={RED} />
  </Frame>
);

(async () => {
  const fonts = await notoSansJp(readFileSync(__filename, "utf8"));
  const plans: [string, ReactNode][] = [["W1", w1], ["W2", w2], ["W3", w3]];
  const checkDir = CHECK ? ARGV[1] : "";
  if (CHECK) mkdirSync(checkDir, { recursive: true });
  for (const [name, node] of plans) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    const out = CHECK ? join(checkDir, `${name}.png`) : join(__dirname, DIR, `thumb-${name}.png`);
    writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    console.log(out);
  }
})();

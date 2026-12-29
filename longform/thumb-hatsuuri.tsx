/**
 * 横動画 2026-12-30-apple-hatsuuri のサムネ3案（12/29・N1〜N3）。
 *   N1（1案目・黄）: Apple初売り／新品？／中古？＋黒札「17eは新品」
 *   N2（2案目・短い縦書き）: 「値引きゼロ」（お会計は定価と同じ・Apple 公式の条件）
 *   N3（3案目・2段の値段）: iPhone 16 初売り 12.8万円（カードの分を引いた額）と中古 11.2万円
 *   実行: npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-hatsuuri.tsx（写真と層は thumb-hatsuuri-prep.py）
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import { notoSansJp } from "@/lib/ogFont";

const W = 1280, H = 720, EDGE = 60;
const RED = "#E11D1D", YELLOW = "#FFE100", BLACK = "#0B0B0F", WHITE = "#FFFFFF";
const DIR = "2026-12-30-apple-hatsuuri";

function Layer({ name }: { name: string }) {
  const buf = readFileSync(join(__dirname, "assets", "hatsuuri-layers", `${name}.png`));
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
  shadow = "0px 10px 20px rgba(0,0,0,0.45)",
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
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const dx = Math.round(Math.cos(a) * w * 10) / 10;
        const dy = Math.round(Math.sin(a) * w * 10) / 10;
        return <div key={`s${i}`} style={{ ...base, position: "absolute", left: dx, top: dy, color: edge, textShadow: shadow }}>{text}</div>;
      })}
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2;
        const dx = Math.round(Math.cos(a) * w * 10) / 10;
        const dy = Math.round(Math.sin(a) * w * 10) / 10;
        return <div key={i} style={{ ...base, position: "absolute", left: dx, top: dy, color: edge }}>{text}</div>;
      })}
      <div style={{ ...base, position: "relative", color }}>{text}</div>
    </div>
  );
}

const T = ({ x, y, children }: { x: number; y: number; children: ReactNode }) => (
  <div style={{ position: "absolute", left: x, top: y, display: "flex" }}>{children}</div>
);

const Plain = ({ text, size, color, spacing = -3 }: { text: string; size: number; color: string; spacing?: number }) => (
  <div style={{ display: "flex", fontSize: size, fontWeight: 900, color, letterSpacing: spacing, lineHeight: 1, whiteSpace: "nowrap" }}>{text}</div>
);

const Tag = ({ x, y, text, size, color, bg = BLACK, pad = 22, spacing = -5 }: { x: number; y: number; text: string; size: number; color: string; bg?: string; pad?: number; spacing?: number }) => (
  <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", height: Math.round(size * 1.28), padding: `0 ${pad}px`, background: bg, boxShadow: "5px 5px 0 rgba(0,0,0,0.45)" }}>
    <Plain text={text} size={size} color={color} spacing={spacing} />
  </div>
);

const Frame = ({ bg, children }: { bg: string; children: ReactNode }) => (
  <div style={{ width: W, height: H, display: "flex", position: "relative", background: bg, fontFamily: "Noto Sans JP", overflow: "hidden" }}>{children}</div>
);

const SOFT = "0px 0px 12px rgba(0,0,0,0.28), 0px 6px 14px rgba(0,0,0,0.28)";
const GLOW = "0px 0px 18px rgba(255,255,255,0.52), 0px 4px 12px rgba(0,0,0,0.35)";

const n1 = (
  <Frame bg={YELLOW}>
    <Layer name="n1" />
    <T x={EDGE} y={46}><SmoothOutline text="Apple初売り" size={124} color={BLACK} edge={WHITE} w={9} spacing={-6} shadow={SOFT} /></T>
    <T x={EDGE} y={196}><SmoothOutline text="新品？" size={158} color={RED} edge={WHITE} w={11} spacing={-7} shadow={SOFT} /></T>
    <T x={EDGE} y={362}><SmoothOutline text="中古？" size={158} color={BLACK} edge={WHITE} w={11} spacing={-7} shadow={SOFT} /></T>
    <Tag x={EDGE} y={540} text="17eは新品" size={104} color={YELLOW} pad={24} />
  </Frame>
);

const n2 = (
  <Frame bg="linear-gradient(110deg, #DDE3EA 0%, #DDE3EA 36%, #FFFFFF 36.2%, #F4F7FA 100%)">
    <Layer name="n2" />
    {["値", "引", "き", "ゼ", "ロ"].map((ch, i) => (
      <T key={ch} x={1062} y={30 + i * 116}>
        <SmoothOutline text={ch} size={122} color={RED} edge={WHITE} w={11} shadow="0px 6px 16px rgba(0,0,0,0.28)" />
      </T>
    ))}
  </Frame>
);

const Bar = ({ y, bg, label, value, valColor }: { y: number; bg: string; label: string; value: string; valColor: string }) => (
  <div style={{ position: "absolute", left: EDGE, top: y, width: 790, height: 184, display: "flex", alignItems: "center", paddingLeft: 28, paddingRight: 28, background: bg, borderRadius: 22, boxShadow: "6px 6px 0 rgba(0,0,0,0.38)" }}>
    <Plain text={label} size={104} color={BLACK} spacing={-7} />
    <div style={{ display: "flex", flexGrow: 1, justifyContent: "flex-end" }}><Plain text={value} size={110} color={valColor} spacing={-7} /></div>
  </div>
);

const n3 = (
  <Frame bg="radial-gradient(circle at 78% 45%, #B91C1C 0%, #7F1212 55%, #3F0808 100%)">
    <Layer name="n3" />
    <T x={EDGE + 4} y={50}><SmoothOutline text="iPhone 16" size={132} color={WHITE} edge={BLACK} w={9} spacing={-5} shadow={GLOW} /></T>
    <Bar y={218} bg={WHITE} label="初売り" value="12.8万" valColor={BLACK} />
    <Bar y={432} bg={YELLOW} label="中古" value="11.2万" valColor={RED} />
  </Frame>
);

(async () => {
  const fonts = await notoSansJp(readFileSync(__filename, "utf8"));
  const plans: [string, ReactNode][] = [["N1", n1], ["N2", n2], ["N3", n3]];
  for (const [name, node] of plans) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    const out = join(__dirname, DIR, `thumb-${name}.png`);
    writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    console.log(out);
  }
})();

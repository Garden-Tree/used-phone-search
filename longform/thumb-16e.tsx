/**
 * 横動画 2026-12-03-iphone16e-review のサムネ3案（12/28・E1〜E3）。
 *   E1（1案目・黄背景・勝ち型）: iPhone 16e／1年半で／電池93%＋黒札「査定−5.4万円」＋実写16e＋ずんだもん驚き顔
 *   E2（2案目・さいちょう式 4〜6文字・数字抜き違和感案）: 明るい斜め2トーン＋大きい青ざめずんだもん＋中央実写16e＋右端赤い縦書き「大損した」
 *   E3（3案目・査定ギャップ視覚対比）: 青〜白高コントラスト＋「1年半使って売った」＋「買取 6.8万円」→「修理歴 1.4万円」
 *   実行: $env:NODE_PATH="$PWD\node_modules"; npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-16e.tsx
 *   写真と層は thumb-16e-prep.py
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import { notoSansJp } from "@/lib/ogFont";

const W = 1280, H = 720, EDGE = 60;
const RED = "#E11D1D", YELLOW = "#FFE100", BLACK = "#0B0B0F", WHITE = "#FFFFFF";
const DIR = "2026-12-03-iphone16e-review";

function Layer({ name }: { name: string }) {
  const buf = readFileSync(join(__dirname, "assets", "16e-layers", `${name}.png`));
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

// E1: 1案目・黄背景（12/28 集計で7回中5回1位の勝ち型）
const e1 = (
  <Frame bg={YELLOW}>
    <Layer name="e1" />
    <T x={EDGE} y={48}><SmoothOutline text="iPhone 16e" size={126} color={BLACK} edge={WHITE} w={9} spacing={-5} shadow={SOFT} /></T>
    <T x={EDGE} y={194}><SmoothOutline text="1年半で" size={146} color={BLACK} edge={WHITE} w={10} spacing={-6} shadow={SOFT} /></T>
    <T x={EDGE} y={348}><SmoothOutline text="電池93%" size={168} color={RED} edge={WHITE} w={11} spacing={-7} shadow={SOFT} /></T>
    <Tag x={EDGE} y={542} text="査定−5.4万円" size={102} color={YELLOW} bg={BLACK} pad={24} spacing={-5} />
  </Frame>
);

// E2: 2案目・さいちょう式（明るい斜め2トーン＋大きい顔＋中央実物＋右端に赤い縦書き4文字のみ）
const e2 = (
  <Frame bg="linear-gradient(110deg, #DDE3EA 0%, #DDE3EA 36%, #FFFFFF 36.2%, #F4F7FA 100%)">
    <Layer name="e2" />
    {["大", "損", "し", "た"].map((ch, i) => (
      <T key={ch} x={1048} y={36 + i * 140}>
        <SmoothOutline text={ch} size={146} color={RED} edge={WHITE} w={12} shadow="0px 6px 16px rgba(0,0,0,0.28)" />
      </T>
    ))}
  </Frame>
);

// E3: 3案目・査定ギャップ視覚対比（6.8万円 → 1.4万円）
const GapBar = ({ y, bg, label, value, valColor }: { y: number; bg: string; label: string; value: string; valColor: string }) => (
  <div style={{ position: "absolute", left: EDGE, top: y, width: 700, height: 178, display: "flex", alignItems: "center", paddingLeft: 28, paddingRight: 28, background: bg, borderRadius: 22, boxShadow: "6px 6px 0 rgba(0,0,0,0.38)" }}>
    <div style={{ display: "flex", flexShrink: 0 }}><Plain text={label} size={82} color={BLACK} spacing={-5} /></div>
    <div style={{ display: "flex", flexGrow: 1, justifyContent: "flex-end" }}><Plain text={value} size={96} color={valColor} spacing={-6} /></div>
  </div>
);

const e3 = (
  <Frame bg="radial-gradient(circle at 78% 45%, #3B82F6 0%, #1D4ED8 48%, #0F2A6B 100%)">
    <Layer name="e3" />
    <T x={EDGE + 4} y={58}><SmoothOutline text="1年半使って売った" size={108} color={WHITE} edge={BLACK} w={9} spacing={-5} shadow={GLOW} /></T>
    <GapBar y={214} bg={WHITE} label="買取" value="6.8万円" valColor="#0F5132" />
    <GapBar y={422} bg={YELLOW} label="修理歴" value="1.4万円" valColor={RED} />
  </Frame>
);

(async () => {
  const fonts = await notoSansJp(readFileSync(__filename, "utf8"));
  const plans: [string, ReactNode][] = [["E1", e1], ["E2", e2], ["E3", e3]];
  for (const [name, node] of plans) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    const out = join(__dirname, DIR, `thumb-${name}.png`);
    writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    console.log(out);
  }
})();

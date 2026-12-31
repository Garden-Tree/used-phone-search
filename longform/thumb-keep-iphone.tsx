/**
 * 横動画 2027-01-04-keep-iphone のサムネ3案（12/31・M1〜M3）。書体と配色は thumb-brand.ts（1/12 判定のプール）。
 *   M1（1案目・C2 山吹）: iPhone 12 が境目＋札「11は替えどき」・ずんだもん
 *   M2（2案目・C1 オフ白方眼）: 13以上 続投／11以下 交換
 *   M3（3案目・C4 深藍×橙）: 13・14・SE3 いつまで使える？
 *   数字は data-query.log（12/31）。公開前日に取り直す
 *   実行: npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-keep-iphone.tsx（層は thumb-keep-iphone-prep.py）
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import { BRAND_FONT_NAMES as F, BRAND_PALETTES as P, loadBrandThumbFonts } from "./thumb-brand";

const W = 1280, H = 720, X = 64;
const DIR = "2027-01-04-keep-iphone";

function Layer({ name }: { name: string }) {
  const b64 = readFileSync(join(__dirname, "assets", "keep-iphone-layers", `${name}.png`)).toString("base64");
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`data:image/png;base64,${b64}`} width={W} height={H} alt="" style={{ position: "absolute", left: 0, top: 0 }} />;
}

type Seg = { t: string; size: number; color: string; font?: string; sp?: number; dy?: number; mr?: number };

/** 書体の違う語を下ぞろえで1行に並べる。edge を渡すと白フチを付ける */
function Line({ segs, edge, w = 10 }: { segs: Seg[]; edge?: string; w?: number }) {
  const row = (over?: string) => segs.map((s, i) => (
    <div key={i} style={{ display: "flex", fontFamily: s.font ?? F.corp, fontWeight: 400, fontSize: s.size, letterSpacing: s.sp ?? -3, lineHeight: 1, whiteSpace: "nowrap", color: over ?? s.color, marginBottom: s.dy ?? 0, marginRight: s.mr ?? 0 }}>{s.t}</div>
  ));
  const n = 32;
  return (
    <div style={{ display: "flex", position: "relative" }}>
      {edge ? Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return <div key={i} style={{ position: "absolute", left: Math.cos(a) * w, top: Math.sin(a) * w, display: "flex", alignItems: "flex-end" }}>{row(edge)}</div>;
      }) : null}
      <div style={{ display: "flex", alignItems: "flex-end", position: "relative" }}>{row()}</div>
    </div>
  );
}

const At = ({ x = X, y, children }: { x?: number; y: number; children: ReactNode }) => (
  <div style={{ position: "absolute", left: x, top: y, display: "flex" }}>{children}</div>
);

const Seat = ({ y, h, bg, shadow, children, pad = 26, up = 18 }: { y: number; h: number; bg: string; shadow: string; children: ReactNode; pad?: number; up?: number }) => (
  <div style={{ position: "absolute", left: X, top: y, height: h, padding: `0 ${pad}px`, display: "flex", alignItems: "center", background: bg, boxShadow: `8px 8px 0 ${shadow}` }}><div style={{ display: "flex", marginTop: -up }}>{children}</div></div>
);

const Frame = ({ bg, spine, grid, op = 1, children }: { bg: string; spine: string; grid?: string; op?: number; children: ReactNode }) => (
  <div style={{ width: W, height: H, display: "flex", position: "relative", background: bg, overflow: "hidden" }}>
    {grid ? Array.from({ length: 21 }, (_, i) => <div key={`v${i}`} style={{ position: "absolute", left: i * 64, top: 0, width: 2, height: H, background: grid, opacity: op }} />) : null}
    {grid ? Array.from({ length: 12 }, (_, i) => <div key={`h${i}`} style={{ position: "absolute", left: 0, top: i * 64, width: W, height: 2, background: grid, opacity: op }} />) : null}
    <div style={{ position: "absolute", left: 0, top: 0, width: 34, height: H, background: spine }} />
    {children}
  </div>
);

const num = (t: string, size: number, color: string, dy = 0, mr = 0): Seg => ({ t, size, color, font: F.barlow, sp: -2, dy, mr });

const { C1, C2, C4 } = P;
const m1 = (
  <Frame bg={C2.bg} spine={C2.spine}>
    <Layer name="m1" />
    <At y={62}><Line edge={C2.outline} segs={[num("iPhone 12", 172, C2.ink, -8, 14), { t: "が", size: 124, color: C2.ink }]} /></At>
    <At x={X + 8} y={236}><Line edge={C2.outline} w={12} segs={[{ t: "境目", size: 246, color: C2.price, font: F.kiwami, sp: -8 }]} /></At>
    <Seat y={510} h={148} bg={C2.tagBg} shadow="rgba(0,0,0,0.3)">
      <Line segs={[num("11", 146, C2.tagFg, -8, 6), { t: "は替えどき", size: 112, color: C2.tagFg }]} />
    </Seat>
  </Frame>
);

const m2 = (
  <Frame bg={C1.bg} spine={C1.spine} grid={C1.grid}>
    <Layer name="m2" />
    <Seat y={80} h={236} bg={C1.accent} shadow={C1.shadow} up={26}>
      <Line segs={[num("13", 218, C1.ink, -14, 6), { t: "以上", size: 112, color: C1.ink, mr: 22 }, { t: "続投", size: 172, color: C1.price }]} />
    </Seat>
    <Seat y={400} h={236} bg={C1.spine} shadow="rgba(0,0,0,0.25)" up={26}>
      <Line segs={[num("11", 218, "#FFFFFF", -14, 6), { t: "以下", size: 112, color: "#FFFFFF", mr: 22 }, { t: "交換", size: 172, color: C1.accent }]} />
    </Seat>
  </Frame>
);

const m3 = (
  <Frame bg={C4.bg} spine={C4.spine} grid={C4.grid} op={0.09}>
    <Layer name="m3" />
    <At y={62}><Line segs={[num("13", 172, C4.ink, -8), { t: "・", size: 100, color: C4.ink, sp: -30, mr: 16 }, num("14", 172, C4.ink, -8), { t: "・", size: 100, color: C4.ink, sp: -30, mr: 16 }, num("SE3", 172, C4.ink, -8)]} /></At>
    <Seat y={252} h={196} bg={C4.accent} shadow={C4.outline}>
      <Line segs={[{ t: "いつまで", size: 176, color: C4.outline }]} />
    </Seat>
    <At y={494}><Line segs={[{ t: "使える？", size: 168, color: C4.ink }]} /></At>
  </Frame>
);

(async () => {
  const fonts = await loadBrandThumbFonts({ text: readFileSync(__filename, "utf8"), accents: ["GenEiKiwamiGo"] });
  for (const [name, node] of [["M1", m1], ["M2", m2], ["M3", m3]] as [string, ReactNode][]) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    writeFileSync(join(__dirname, DIR, `thumb-${name}.png`), Buffer.from(await res.arrayBuffer()));
    console.log(name);
  }
})();

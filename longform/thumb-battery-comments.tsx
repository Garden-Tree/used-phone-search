/**
 * 横動画 2027-01-04-battery-comments のサムネ3案（1/1・V1〜V3）。書体と配色は thumb-brand.ts（1/12 判定のプール）。
 *   V1（1案目・C2 山吹）: iPhoneの電池 何%で替える？
 *   V2（2案目・C7 深藍×ライム）: 同じ82% 答えが逆
 *   V3（3案目・C1 オフ白方眼）: 80%切った 交換は2台だけ
 *   実行: npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-battery-comments.tsx（層は thumb-battery-comments-prep.py）
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import { BRAND_FONT_NAMES as F, BRAND_PALETTES as P, loadBrandThumbFonts } from "./thumb-brand";

const W = 1280, H = 720, X = 64;
const DIR = "2027-01-04-battery-comments";

function Layer({ name }: { name: string }) {
  const b64 = readFileSync(join(__dirname, "assets", "battery-comments-layers", `${name}.png`)).toString("base64");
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

const { C1, C2, C7 } = P;
const v1 = (
  <Frame bg={C2.bg} spine={C2.spine}>
    <Layer name="v1" />
    <At y={54}><Line edge={C2.outline} segs={[num("iPhone", 186, C2.ink, -8, 10), { t: "の電池", size: 146, color: C2.ink }]} /></At>
    <At x={X + 8} y={226}><Line edge={C2.outline} w={12} segs={[{ t: "何", size: 268, color: C2.price, font: F.kiwami, sp: -8 }, num("%", 290, C2.price, -16, 8), { t: "で", size: 224, color: C2.price, font: F.kiwami, sp: -8 }]} /></At>
    <Seat y={514} h={150} bg={C2.tagBg} shadow="rgba(0,0,0,0.3)">
      <Line segs={[{ t: "替える？", size: 144, color: C2.tagFg }]} />
    </Seat>
  </Frame>
);

const v2 = (
  <Frame bg={C7.bg} spine={C7.spine} grid={C7.grid} op={0.09}>
    <Layer name="v2" />
    <At y={56}><Line segs={[{ t: "電池", size: 124, color: C7.ink, mr: 24 }, num("82", 330, C7.accent, -22), num("%", 220, C7.accent, -12)]} /></At>
    <Seat y={396} h={236} bg={C7.accent} shadow={C7.shadow} up={24}>
      <Line segs={[{ t: "替えどき？", size: 158, color: C7.accentInk }]} />
    </Seat>
  </Frame>
);

const v3 = (
  <Frame bg={C1.bg} spine={C1.spine} grid={C1.grid}>
    <Layer name="v3" />
    <At y={64}><Line segs={[num("80%", 230, C1.ink, -14, 16), { t: "切った", size: 140, color: C1.ink }]} /></At>
    <Seat y={284} h={160} bg={C1.spine} shadow="rgba(0,0,0,0.25)">
      <Line segs={[{ t: "電池交換は", size: 140, color: "#FFFFFF" }]} />
    </Seat>
    <At y={438}><Line segs={[num("2", 240, C1.price, -16, 4), { t: "台だけ", size: 176, color: C1.price }]} /></At>
  </Frame>
);

(async () => {
  const fonts = await loadBrandThumbFonts({ text: readFileSync(__filename, "utf8"), accents: ["GenEiKiwamiGo"] });
  for (const [name, node] of [["V1", v1], ["V2", v2], ["V3", v3]] as [string, ReactNode][]) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    writeFileSync(join(__dirname, DIR, `thumb-${name}.png`), Buffer.from(await res.arrayBuffer()));
    console.log(name);
  }
})();

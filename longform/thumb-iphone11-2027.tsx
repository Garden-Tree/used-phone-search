/**
 * 横動画 2027-01-07-iphone11-2027 のサムネ3案（12/30・L1〜L3）。書体と配色は thumb-brand.ts（1/12 判定のプール）。
 *   L1（1案目・C2 山吹）: 11 2027年も使う？＋札「秋が節目」・ずんだもん
 *   L2（2案目・C1 オフ白方眼）: 11の人 替え先は？ 13・15 Pro・17e
 *   L3（3案目・C4 深藍×橙）: 11→17e 高い？ 1年1.7万円 13とほぼ同じ
 *   数字は data-query.log（12/30）。公開前日に取り直す
 *   実行: npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-iphone11-2027.tsx（層は thumb-iphone11-2027-prep.py）
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import { BRAND_FONT_NAMES as F, BRAND_PALETTES as P, loadBrandThumbFonts } from "./thumb-brand";

const W = 1280, H = 720, X = 64;
const DIR = "2027-01-07-iphone11-2027";

function Layer({ name }: { name: string }) {
  const b64 = readFileSync(join(__dirname, "assets", "iphone11-2027-layers", `${name}.png`)).toString("base64");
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
const l1 = (
  <Frame bg={C2.bg} spine={C2.spine}>
    <Layer name="l1" />
    <At y={62}><Line edge={C2.outline} segs={[num("11", 176, C2.price, -9, 30), num("2027", 164, C2.ink, -8), { t: "年も", size: 138, color: C2.ink }]} /></At>
    <At x={X + 12} y={232}><Line edge={C2.outline} w={12} segs={[{ t: "使う？", size: 232, color: C2.price, font: F.kiwami, sp: -8 }]} /></At>
    <Seat y={500} h={156} bg={C2.tagBg} shadow="rgba(0,0,0,0.3)">
      <Line segs={[{ t: "秋が節目", size: 138, color: C2.tagFg }]} />
    </Seat>
  </Frame>
);

const l2 = (
  <Frame bg={C1.bg} spine={C1.spine} grid={C1.grid}>
    <Layer name="l2" />
    <At y={62}><Line segs={[num("iPhone 11", 158, C1.ink, -8, 14), { t: "の人", size: 128, color: C1.ink }]} /></At>
    <Seat y={236} h={212} bg={C1.accent} shadow={C1.shadow} up={26}>
      <Line segs={[{ t: "替え先", size: 176, color: C1.ink, mr: 10 }, { t: "は？", size: 150, color: C1.price }]} />
    </Seat>
    <At y={496}><Line segs={[num("13", 146, C1.price, -8), { t: "・", size: 104, color: C1.ink, sp: -34, mr: 20 }, num("15 Pro", 146, C1.price, -8), { t: "・", size: 104, color: C1.ink, sp: -34, mr: 20 }, num("17e", 146, C1.price, -8)]} /></At>
  </Frame>
);

const l3 = (
  <Frame bg={C4.bg} spine={C4.spine} grid={C4.grid} op={0.09}>
    <Layer name="l3" />
    <At y={62}><Line segs={[num("11", 172, C4.ink, -8, 10), { t: "→", size: 120, color: C4.accent, mr: 10 }, num("17e", 172, C4.ink, -8, 20), { t: "高い？", size: 118, color: C4.ink }]} /></At>
    <Seat y={246} h={190} bg={C4.accent} shadow={C4.outline}>
      <Line segs={[{ t: "1年", size: 128, color: C4.outline, mr: 14 }, num("1.7", 214, C4.outline, -12), { t: "万円", size: 140, color: C4.outline }]} />
    </Seat>
    <At y={490}><Line segs={[num("13", 206, C4.accent, -12, 6), { t: "とほぼ同じ", size: 122, color: C4.ink }]} /></At>
  </Frame>
);

(async () => {
  const fonts = await loadBrandThumbFonts({ text: readFileSync(__filename, "utf8"), accents: ["GenEiKiwamiGo"] });
  for (const [name, node] of [["L1", l1], ["L2", l2], ["L3", l3]] as [string, ReactNode][]) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    writeFileSync(join(__dirname, DIR, `thumb-${name}.png`), Buffer.from(await res.arrayBuffer()));
    console.log(name);
  }
})();

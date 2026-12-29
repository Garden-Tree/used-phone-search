/**
 * 横動画 2027-01-03-se2-2027 のサムネ3案（12/29・G1〜G3）。書体と配色は thumb-brand.ts（1/12 判定のプール）。
 *   G1（1案目・C2 山吹）: SE2 2027年も使う？＋札「電池1.2万円」・ずんだもん
 *   G2（2案目・C1 オフ白方眼）: SE2の電池交換 1.2万円 損？得？
 *   G3（3案目・C7 深藍×ライム）: SE2どっち？ 電池1.2万円／SE3 ＋2.4万円
 *   数字は data-query.log（12/29）: 電池交換 12,000円・SE3 への足し前 24,009円。公開前日に取り直す
 *   実行: npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-se2-2027.tsx（層は thumb-se2-2027-prep.py）
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import { BRAND_FONT_NAMES as F, BRAND_PALETTES as P, loadBrandThumbFonts } from "./thumb-brand";

const W = 1280, H = 720, X = 64;
const DIR = "2027-01-03-se2-2027";

function Layer({ name }: { name: string }) {
  const b64 = readFileSync(join(__dirname, "assets", "se2-2027-layers", `${name}.png`)).toString("base64");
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
const g1 = (
  <Frame bg={C2.bg} spine={C2.spine}>
    <Layer name="g1" />
    <At y={62}><Line edge={C2.outline} segs={[num("SE2", 164, C2.ink, -8, 30), num("2027", 164, C2.ink, -8), { t: "年も", size: 138, color: C2.ink }]} /></At>
    <At x={X + 12} y={232}><Line edge={C2.outline} w={12} segs={[{ t: "使う？", size: 232, color: C2.price, font: F.kiwami, sp: -8 }]} /></At>
    <Seat y={500} h={156} bg={C2.tagBg} shadow="rgba(0,0,0,0.3)">
      <Line segs={[{ t: "電池", size: 122, color: C2.tagFg }, num("1.2", 160, C2.tagFg, -9), { t: "万円", size: 122, color: C2.tagFg }]} />
    </Seat>
  </Frame>
);

const g2 = (
  <Frame bg={C1.bg} spine={C1.spine} grid={C1.grid}>
    <Layer name="g2" />
    <At y={64}><Line segs={[num("SE2", 166, C1.price, -8), { t: "の電池交換", size: 126, color: C1.ink }]} /></At>
    <Seat y={236} h={212} bg={C1.accent} shadow={C1.shadow} up={26}>
      <Line segs={[num("1.2", 256, C1.price, -14), { t: "万円", size: 192, color: C1.ink }]} />
    </Seat>
    <At y={474}><Line segs={[{ t: "損？", size: 182, color: C1.ink }, { t: "得？", size: 182, color: C1.price }]} /></At>
  </Frame>
);

const g3 = (
  <Frame bg={C7.bg} spine={C7.spine} grid={C7.grid} op={0.09}>
    <Layer name="g3" />
    <At y={62}><Line segs={[num("SE2", 164, C7.accent, -8, 26), { t: "どっち？", size: 142, color: C7.ink }]} /></At>
    <Seat y={246} h={184} bg={C7.accent} shadow={C7.shadow}>
      <Line segs={[{ t: "電池", size: 136, color: C7.accentInk }, num("1.2", 180, C7.price, -10), { t: "万円", size: 136, color: C7.accentInk }]} />
    </Seat>
    <Seat y={466} h={184} bg={C7.price} shadow={C7.shadow}>
      <Line segs={[num("SE3", 172, C7.ink, -9, 34), num("+2.4", 180, C7.ink, -10), { t: "万円", size: 124, color: C7.ink }]} />
    </Seat>
  </Frame>
);

(async () => {
  const fonts = await loadBrandThumbFonts({ text: readFileSync(__filename, "utf8"), accents: ["GenEiKiwamiGo"] });
  for (const [name, node] of [["G1", g1], ["G2", g2], ["G3", g3]] as [string, ReactNode][]) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    writeFileSync(join(__dirname, DIR, `thumb-${name}.png`), Buffer.from(await res.arrayBuffer()));
    console.log(name);
  }
})();

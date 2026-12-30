/**
 * SE3「まだ使う？」（oKXwnypRDVs・11/23 公開）の A/B テスト用サムネ2案（12/30・K1/K2）。今の S2（紺・白い背面）と3枚で比べる。
 *   K1（C2 山吹）: 言葉は S2 と同じ「SE3 まだ使う？ 電池1.2万円」・ずんだもん → 見た目だけの差を見る
 *   K2（C1 オフ白方眼）: 「SE3 あと何年？」（動画 0:40 の章で答えている）
 *   実行: npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-se3-retest.tsx（層は thumb-se3-retest-prep.py）
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import { BRAND_FONT_NAMES as F, BRAND_PALETTES as P, loadBrandThumbFonts } from "./thumb-brand";

const W = 1280, H = 720, X = 64;
const DIR = "2026-12-01-iphonese3-keep";

function Layer({ name }: { name: string }) {
  const b64 = readFileSync(join(__dirname, "assets", "se3-retest-layers", `${name}.png`)).toString("base64");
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

const { C1, C2 } = P;
const k1 = (
  <Frame bg={C2.bg} spine={C2.spine}>
    <Layer name="k1" />
    <At y={62}><Line edge={C2.outline} segs={[{ t: "iPhone", size: 138, color: C2.ink, mr: 26 }, num("SE3", 176, C2.ink, -9)]} /></At>
    <At x={X + 4} y={262}><Line edge={C2.outline} w={12} segs={[{ t: "まだ使う？", size: 172, color: C2.price, font: F.kiwami, sp: -6 }]} /></At>
    <Seat y={496} h={158} bg={C2.tagBg} shadow="rgba(0,0,0,0.3)">
      <Line segs={[{ t: "電池", size: 122, color: C2.tagFg }, num("1.2", 160, C2.tagFg, -9), { t: "万円", size: 122, color: C2.tagFg }]} />
    </Seat>
  </Frame>
);

const k2 = (
  <Frame bg={C1.bg} spine={C1.spine} grid={C1.grid}>
    <Layer name="k2" />
    <At y={62}><Line edge={C1.bg} segs={[{ t: "iPhone", size: 138, color: C1.ink, mr: 26 }, num("SE3", 176, C1.price, -9)]} /></At>
    <Seat y={236} h={222} bg={C1.accent} shadow={C1.shadow} up={14}>
      <Line segs={[{ t: "あと何年？", size: 176, color: C1.ink, sp: -12 }]} />
    </Seat>
    <At y={506}><Line edge={C1.bg} segs={[{ t: "電池", size: 126, color: C1.ink }, num("1.2", 172, C1.price, -10), { t: "万円", size: 126, color: C1.ink }]} /></At>
  </Frame>
);

(async () => {
  const fonts = await loadBrandThumbFonts({ text: readFileSync(__filename, "utf8"), accents: ["GenEiKiwamiGo"] });
  for (const [name, node] of [["K1", k1], ["K2", k2]] as [string, ReactNode][]) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    writeFileSync(join(__dirname, DIR, `thumb-${name}.png`), Buffer.from(await res.arrayBuffer()));
    console.log(name);
  }
})();

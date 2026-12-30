/**
 * 横動画 2026-12-31-iphone-tradein-vs-buyback のサムネ3案（T1〜T3）。
 * 書体と配色は longform/thumb-brand.ts（12/29 確定プール・1/12 判定）。
 *   T1（1案目・C2 山吹全面×藍縦帯）: iPhone下取り / 最大6.3万差 / 藍札「買取で2倍超」
 *   T2（2案目・C1 オフ白方眼×藍縦帯）: キャリア下取り / 損してない？ / 赤札「最大6.3万円差」
 *   T3（3案目・C4 深藍方眼×アンバー橙）: iPhone売るなら / 下取り vs 買取 / 橙札「最大6.3万円差」
 *   実行: $env:NODE_PATH="$PWD\node_modules"; npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-tradein-20261231.tsx
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import { BRAND_FONT_NAMES as F, BRAND_PALETTES as P, loadBrandThumbFonts } from "./thumb-brand";

const W = 1280, H = 720, X = 60;
const DIR = "2026-12-31-iphone-tradein-vs-buyback";

function Layer({ name }: { name: string }) {
  const b64 = readFileSync(join(__dirname, "assets", "tradein-20261231-layers", `${name}.png`)).toString("base64");
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`data:image/png;base64,${b64}`} width={W} height={H} alt="" style={{ position: "absolute", left: 0, top: 0 }} />;
}

type Seg = { t: string; size: number; color: string; font?: string; sp?: number; dy?: number; mr?: number };

function Line({ segs, edge, w = 11 }: { segs: Seg[]; edge?: string; w?: number }) {
  const row = (over?: string) =>
    segs.map((s, i) => (
      <div
        key={i}
        style={{
          display: "flex",
          fontFamily: s.font ?? F.corp,
          fontWeight: 400,
          fontSize: s.size,
          letterSpacing: s.sp ?? -4,
          lineHeight: 1,
          whiteSpace: "nowrap",
          color: over ?? s.color,
          marginBottom: s.dy ?? 0,
          marginRight: s.mr ?? 0,
        }}
      >
        {s.t}
      </div>
    ));
  return (
    <div style={{ display: "flex", position: "relative" }}>
      {edge
        ? Array.from({ length: 32 }, (_, i) => {
            const a = (i / 32) * Math.PI * 2;
            return (
              <div key={i} style={{ position: "absolute", left: Math.cos(a) * w, top: Math.sin(a) * w, display: "flex", alignItems: "flex-end" }}>
                {row(edge)}
              </div>
            );
          })
        : null}
      <div style={{ display: "flex", alignItems: "flex-end", position: "relative" }}>{row()}</div>
    </div>
  );
}

const At = ({ x = X, y, children }: { x?: number; y: number; children: ReactNode }) => (
  <div style={{ position: "absolute", left: x, top: y, display: "flex" }}>{children}</div>
);

const Seat = ({
  y,
  h,
  bg,
  shadow,
  border,
  children,
  pad = 26,
  up = 10,
}: {
  y: number;
  h: number;
  bg: string;
  shadow: string;
  border?: string;
  children: ReactNode;
  pad?: number;
  up?: number;
}) => (
  <div
    style={{
      position: "absolute",
      left: X,
      top: y,
      height: h,
      padding: `0 ${pad}px`,
      display: "flex",
      alignItems: "center",
      background: bg,
      ...(border ? { border } : {}),
      boxShadow: `9px 9px 0 ${shadow}`,
    }}
  >
    <div style={{ display: "flex", marginTop: -up }}>{children}</div>
  </div>
);

const Frame = ({ bg, spine, grid, op = 1, children }: { bg: string; spine: string; grid?: string; op?: number; children: ReactNode }) => (
  <div style={{ width: W, height: H, display: "flex", position: "relative", background: bg, overflow: "hidden" }}>
    {grid
      ? Array.from({ length: 21 }, (_, i) => (
          <div key={`v${i}`} style={{ position: "absolute", left: i * 64, top: 0, width: 2, height: H, background: grid, opacity: op }} />
        ))
      : null}
    {grid
      ? Array.from({ length: 12 }, (_, i) => (
          <div key={`h${i}`} style={{ position: "absolute", left: 0, top: i * 64, width: W, height: 2, background: grid, opacity: op }} />
        ))
      : null}
    <div style={{ position: "absolute", left: 0, top: 0, width: 34, height: H, background: spine }} />
    {children}
  </div>
);

const { C1, C2, C4 } = P;
const numB = (t: string, size: number, color: string, dy = 0, mr = 0): Seg => ({ t, size, color, font: F.barlow, sp: -2, dy, mr });
const numA = (t: string, size: number, color: string, dy = 0, mr = 0): Seg => ({ t, size, color, font: F.anton, sp: -1, dy, mr });

// T1（1案目・C2 山吹全面×藍縦帯）
const t1 = (
  <Frame bg={C2.bg} spine={C2.spine}>
    <Layer name="t1" />
    <At y={56}>
      <Line edge={C2.outline} w={11} segs={[numA("iPhone", 118, C2.ink, -4, 16), { t: "下取り", size: 128, color: C2.ink, sp: -6 }]} />
    </At>
    <At y={226}>
      <Line
        edge={C2.outline}
        w={13}
        segs={[
          { t: "最大", size: 150, color: C2.price, font: F.kiwami, sp: -10, mr: 4 },
          numA("6.3", 198, C2.price, -10, 6),
          { t: "万差", size: 150, color: C2.price, font: F.kiwami, sp: -10 },
        ]}
      />
    </At>
    <Seat y={498} h={148} bg={C2.tagBg} shadow="rgba(0,0,0,0.34)" pad={26} up={6}>
      <Line
        segs={[
          { t: "買取で", size: 102, color: C2.tagFg, sp: -5, mr: 8 },
          numA("2", 126, "#FFFFFF", -8, 2),
          { t: "倍超", size: 102, color: "#FFFFFF", sp: -5 },
        ]}
      />
    </Seat>
  </Frame>
);

// T2（2案目・C1 オフ白方眼×藍縦帯×山吹座布団）
const t2 = (
  <Frame bg={C1.bg} spine={C1.spine} grid={C1.grid} op={0.9}>
    <Layer name="t2" />
    <At y={60}>
      <Line segs={[{ t: "キャリア下取り", size: 112, color: C1.spine, sp: -6 }]} />
    </At>
    <Seat y={214} h={218} bg={C1.accent} shadow={C1.shadow} pad={28} up={8}>
      <Line segs={[{ t: "損してない？", size: 146, color: C1.ink, sp: -8 }]} />
    </Seat>
    <Seat y={494} h={150} bg={C1.price} shadow="rgba(30,27,75,0.28)" pad={28} up={6}>
      <Line
        segs={[
          { t: "最大", size: 100, color: "#FFFFFF", sp: -4, mr: 8 },
          numB("6.3", 136, "#FFFFFF", -10, 4),
          { t: "万円差", size: 100, color: "#FFFFFF", sp: -4 },
        ]}
      />
    </Seat>
  </Frame>
);

// T3（3案目・C4 深藍方眼×アンバー橙）
const t3 = (
  <Frame bg={C4.bg} spine={C4.spine} grid={C4.grid} op={0.12}>
    <Layer name="t3" />
    <At y={54}>
      <Line segs={[numB("iPhone", 118, C4.accent, -4, 16), { t: "売るなら", size: 118, color: C4.ink, sp: -5 }]} />
    </At>
    <At y={226}>
      <Line
        edge={C4.outline}
        w={9}
        segs={[
          { t: "下取り", size: 142, color: "#FFFFFF", sp: -7, mr: 10 },
          numB("vs", 136, C4.accent, -4, 10),
          { t: "買取", size: 142, color: C4.accent, sp: -7 },
        ]}
      />
    </At>
    <Seat y={496} h={148} bg={C4.accent} shadow="#0B0A1F" border={`4px solid ${C4.border}`} pad={28} up={6}>
      <Line
        segs={[
          { t: "最大", size: 100, color: "#111827", sp: -4, mr: 8 },
          numB("6.3", 136, "#111827", -10, 4),
          { t: "万円差", size: 100, color: "#111827", sp: -4 },
        ]}
      />
    </Seat>
  </Frame>
);

(async () => {
  const src = readFileSync(__filename, "utf8");
  const fonts = await loadBrandThumbFonts({
    text: src + "iPhone下取り最大6.3万差買取で2倍超キャリア損してない？売るならvs",
    numbers: ["Barlow Condensed", "Anton"],
    accents: ["GenEiKiwamiGo"],
  });
  const plans: [string, ReactNode][] = [
    ["T1", t1],
    ["T2", t2],
    ["T3", t3],
  ];
  for (const [name, node] of plans) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    const out = join(__dirname, DIR, `thumb-${name}.png`);
    writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    console.log("saved", out);
  }
})();

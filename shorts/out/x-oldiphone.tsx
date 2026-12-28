// X 用: 引き出しの古い iPhone の買取価格（中古の上限・モバステ・12/27 取得）のグラフ 1200x675（12/29 用）
//   npx tsx --tsconfig .claude/tsconfig.longform.json shorts/out/x-oldiphone.tsx
import { readFileSync, writeFileSync } from "node:fs";
import { ImageResponse } from "next/og";
import { notoSansJp } from "@/lib/ogFont";

const NAVY = "#1E1B4B", RED = "#E11D48", MUTE = "#64748B";
const rows: [string, number][] = [["13", 36500], ["12", 17500], ["11", 14500], ["XR", 7500], ["8", 4500]];
const X = 210, MAX = 640, H = 84;

const view = (
  <div style={{ width: 1200, height: 675, display: "flex", position: "relative", background: "white", fontFamily: "Noto Sans JP", color: NAVY }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 118, display: "flex", alignItems: "center", justifyContent: "center", background: NAVY, color: "white", fontSize: 64, fontWeight: 900 }}>古いiPhone、いくらで売れる？</div>
    {rows.map(([name, v], i) => {
      const w = Math.round((v / rows[0][1]) * MAX);
      return (
        <div key={name} style={{ position: "absolute", left: 0, top: 140 + i * 96, width: 1200, height: H, display: "flex" }}>
          <div style={{ position: "absolute", left: 60, top: 0, height: H, display: "flex", alignItems: "center", fontSize: 68, fontWeight: 900 }}>{name}</div>
          <div style={{ position: "absolute", left: X, top: 10, width: w, height: H - 20, display: "flex", background: RED, borderRadius: 8 }} />
          <div style={{ position: "absolute", left: X + w + 22, top: 0, height: H, display: "flex", alignItems: "center", fontSize: 64, fontWeight: 900, color: RED }}>{`${v.toLocaleString("ja-JP")}円`}</div>
        </div>
      );
    })}
    <div style={{ position: "absolute", left: 0, top: 630, width: 1200, display: "flex", justifyContent: "center", fontSize: 24, fontWeight: 500, color: MUTE }}>中古の買取の上限・いちばん小さい容量・モバステ（12/27）</div>
  </div>
);

(async () => {
  const res = new ImageResponse(view, { width: 1200, height: 675, fonts: await notoSansJp(readFileSync(__filename, "utf8")) });
  writeFileSync("shorts/out/x-oldiphone.png", Buffer.from(await res.arrayBuffer()));
})();

/**
 * 横動画 2026-12-14-yearend-buy-wait のサムネ（12/12）。A/B を「文字だけ」でなく「テイスト」で変える最初の回（ideas/2026-12-12-thumb-ab.md）
 *   伝えること（3案共通）: 年末に買う？ 初売りまで待つ？
 *   Y1: 今の型（暗い紺・白／黄の大文字・赤札・右に iPhone 13）
 *   Y2: 明るい黄の地＋大きな iPhone 13＋ずんだもん（驚き顔）。文字は Y1 と同じ
 *   Y3: 濃い赤の地に値段の帯（年末 5万円／初売り ？円）＋右に iPhone 13
 *   層: python で assets/yearend-layers/（13k-big＝13keep と同じ写真・zun＝立ち絵の上半分・blank）
 *   npx tsx --tsconfig .claude/tsconfig.longform.json longform/thumb-yearend.tsx [--check <dir>]
 *   python -I longform/thumb-bf-check.py --set=yearend [<dir>]
 * 数字: 5万円（5.08万円）＝data-query.log（12/11）の iPhone 13 128GB の相場（中央値 50,800円・10/15 から ±0）。12/13 に取り直す
 * 写真: iPhone 13 for Tora — Tatsuo Yamashita / CC BY 2.0 / Wikimedia Commons。ずんだもん立ち絵：坂本アヒル様
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import { notoSansJp } from "@/lib/ogFont";

const W = 1280, H = 720, EDGE = 60;
const RED = "#E11D1D", YELLOW = "#FFE100", BLACK = "#0B0B0F", WHITE = "#FFFFFF", NAVY = "#14213D";
const ARGV = process.argv.slice(2);
const CHECK = ARGV[0] === "--check";
const DIR = "2026-12-14-yearend-buy-wait";
const OUTC = (c: string) => (CHECK && (c === BLACK || c === WHITE) ? "#808080" : c);
const DARK = "radial-gradient(circle at 74% 100%, #3A4260 0%, #161B2C 42%, #06070B 100%)";

function Layer({ name }: { name: string }) {
  if (CHECK) return null;
  const buf = readFileSync(join(__dirname, "assets", "yearend-layers", `${name}.png`));
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`data:image/png;base64,${buf.toString("base64")}`} width={W} height={H} alt="" style={{ position: "absolute", left: 0, top: 0 }} />;
}
function Outlined({ text, size, color, w, spacing = -4, edge = BLACK }: { text: string; size: number; color: string; w: number; spacing?: number; edge?: string }) {
  const base = { display: "flex", fontSize: size, fontWeight: 900, letterSpacing: spacing, lineHeight: 1, whiteSpace: "nowrap" } as const;
  return (
    <div style={{ display: "flex", position: "relative" }}>
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return <div key={i} style={{ ...base, position: "absolute", left: Math.round(Math.cos(a) * w), top: Math.round(Math.sin(a) * w), color: OUTC(edge) }}>{text}</div>;
      })}
      <div style={{ ...base, position: "relative", color }}>{text}</div>
    </div>
  );
}
const T = ({ x, y, children }: { x: number; y: number; children: ReactNode }) => <div style={{ position: "absolute", left: x, top: y, display: "flex" }}>{children}</div>;
const Plain = ({ text, size, color, spacing = -3 }: { text: string; size: number; color: string; spacing?: number }) => (
  <div style={{ display: "flex", fontSize: size, fontWeight: 900, color, letterSpacing: spacing, lineHeight: 1, whiteSpace: "nowrap" }}>{text}</div>
);
const Tag = ({ x, y, text, size, color, bg = WHITE, pad = 18, spacing = -3 }: { x: number; y: number; text: string; size: number; color: string; bg?: string; pad?: number; spacing?: number }) => (
  <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", height: Math.round(size * 1.28), padding: `0 ${pad}px`, background: CHECK ? "#000000" : bg, ...(CHECK ? {} : { boxShadow: "5px 5px 0 rgba(0,0,0,0.6)" }) }}>
    <Plain text={text} size={size} color={color} spacing={spacing} />
  </div>
);
const Frame = ({ bg, children }: { bg: string; children: ReactNode }) => (
  <div style={{ width: W, height: H, display: "flex", position: "relative", background: CHECK ? "#000000" : bg, fontFamily: "Noto Sans JP", overflow: "hidden" }}>{children}</div>
);

// Y1: 今の型。中古iPhone（白 150）／年末に買う？（黄 172・リンゴマークを隠さない）／札 初売り待つ？（赤 140）
const y1 = (
  <Frame bg={DARK}>
    <Layer name="13k-big" />
    <T x={EDGE + 6} y={58}><Outlined text="中古iPhone" size={150} color={WHITE} w={7} spacing={-4} /></T>
    <T x={EDGE + 10} y={232}><Outlined text="年末に買う？" size={172} color={YELLOW} w={10} spacing={-12} /></T>
    <Tag x={EDGE} y={470} text="初売り待つ？" size={140} color={RED} pad={18} spacing={-7} />
  </Frame>
);

// Y2: 黄の地＋大きな iPhone 13＋右下にずんだもん（驚き顔）。文字の配置・大きさは Y1 と同じ（黄の地なので 中古iPhone 黒・年末に買う？ 赤・どちらも白ふち／黒札に黄 初売り待つ？）
const y2 = (
  <Frame bg={YELLOW}>
    <Layer name="zun-phone2" />
    <T x={EDGE + 6} y={58}><Outlined text="中古iPhone" size={150} color={BLACK} w={8} spacing={-4} edge={WHITE} /></T>
    <T x={EDGE + 10} y={232}><Outlined text="年末に買う？" size={172} color={RED} w={12} spacing={-12} edge={WHITE} /></T>
    <Tag x={EDGE} y={470} text="初売り待つ？" size={140} color={YELLOW} bg={BLACK} pad={18} spacing={-7} />
  </Frame>
);

// Y3: 濃い赤の地に値段の帯（縦2段）＋右に iPhone 13。中古iPhone（白 140）／白の帯 年末 5万円／黄の帯 初売り ？円
const Bar = ({ y, bg, label, value }: { y: number; bg: string; label: string; value: string }) => (
  <div style={{ position: "absolute", left: EDGE, top: y, width: 870, height: 206, display: "flex", alignItems: "center", paddingLeft: 30, paddingRight: 34, background: CHECK ? "#000000" : bg, borderRadius: 24, ...(CHECK ? {} : { boxShadow: "6px 6px 0 rgba(0,0,0,0.45)" }) }}>
    <div style={{ display: "flex", width: 340 }}><Plain text={label} size={124} color={CHECK ? "#FFFFFF" : BLACK} spacing={-6} /></div>
    <div style={{ display: "flex", flexGrow: 1, justifyContent: "flex-end" }}><Plain text={value} size={172} color={RED} spacing={-10} /></div>
  </div>
);
const y3 = (
  <Frame bg="radial-gradient(circle at 85% 50%, #9A1820 0%, #5A0A10 55%, #2A0408 100%)">
    <Layer name="card-phone" />
    <T x={EDGE + 4} y={58}><Plain text="中古iPhone" size={140} color={WHITE} spacing={-4} /></T>
    <Bar y={214} bg={WHITE} label="年末" value="5万円" />
    <Bar y={446} bg={YELLOW} label="初売り" value="？円" />
  </Frame>
);

(async () => {
  const fonts = await notoSansJp(readFileSync(__filename, "utf8"));
  const plans: [string, ReactNode][] = [["Y1", y1], ["Y2", y2], ["Y3", y3]];
  const checkDir = CHECK ? ARGV[1] : "";
  if (CHECK) mkdirSync(checkDir, { recursive: true });
  for (const [name, node] of plans) {
    const res = new ImageResponse(<>{node}</>, { width: W, height: H, fonts });
    const out = CHECK ? join(checkDir, `${name}.png`) : join(__dirname, DIR, `thumb-${name}.png`);
    writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    console.log(out);
  }
})();

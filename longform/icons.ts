/**
 * 画面の図に使うアイコン（12/31〜・ユーザー「文字を減らして図やバッジで」）。lucide-react の線画を SVG の data URI にする
 * （satori は lucide の部品をそのまま描けない）。名前は lucide のファイル名（"battery-low" など）
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

type Node = [string, Record<string, string>];
const phone: Node = ["rect", { width: "14", height: "20", x: "5", y: "2", rx: "2" }];
/** lucide にない絵 */
const OWN: Record<string, Node[]> = {
  "phone-crack": [phone, ["path", { d: "m13 2-2 5 3 3-4 4 2 3-2 5" }], ["path", { d: "m14 10 5-2" }], ["path", { d: "m10 14-5-1" }]],
};
const cache = new Map<string, Node[]>();
function nodes(name: string): Node[] {
  if (OWN[name]) return OWN[name];
  const hit = cache.get(name);
  if (hit) return hit;
  if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`アイコンの名前がおかしい: ${name}`);
  const src = readFileSync(join(process.cwd(), "node_modules/lucide-react/dist/esm/icons", `${name}.mjs`), "utf8");
  const m = src.match(/const __iconNode = (\[[\s\S]*?\n?\]);\n/);
  if (!m) throw new Error(`アイコンが読めない: ${name}`);
  const v = new Function(`return ${m[1]}`)() as Node[];
  cache.set(name, v);
  return v;
}
export function iconSrc(name: string, size: number, color: string, stroke = 2): string {
  const body = nodes(name).map(([tag, a]) => `<${tag} ${Object.entries(a).filter(([k]) => k !== "key").map(([k, v]) => `${k}="${v}"`).join(" ")}/>`).join("");
  return `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`).toString("base64")}`;
}

import { AIRPODS_MODELS } from "@/lib/airpodsCatalog";
import { hubOgImage } from "@/lib/hubOgImage";

// 中古AirPodsの一覧（/airpods）の OGP 画像。作りは lib/hubOgImage.tsx（在庫の多い3機種）。ビルドのたびに作る
export const dynamic = "force-static";

export const alt = "中古AirPodsの相場一覧";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return hubOgImage("AirPods", AIRPODS_MODELS);
}

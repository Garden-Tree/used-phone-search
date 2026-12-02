import { SURFACE_MODELS } from "@/lib/surfaceCatalog";
import { hubOgImage } from "@/lib/hubOgImage";

// 中古Surfaceの一覧（/surface）の OGP 画像。作りは lib/hubOgImage.tsx（在庫の多い3機種）。ビルドのたびに作る
export const dynamic = "force-static";

export const alt = "中古Surfaceの相場一覧";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return hubOgImage("Surface", SURFACE_MODELS);
}

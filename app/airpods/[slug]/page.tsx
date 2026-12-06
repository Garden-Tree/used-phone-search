import { AIRPODS_MODELS } from "@/lib/airpodsCatalog";
import { modelToSlug } from "@/lib/catalog";

// 中古AirPods の機種別ページ（2026-12-03〜）。中身は iPhone・Watch の機種別ページと共通（AirPods のときだけ中で分岐する）
export { default, generateMetadata } from "@/app/iphone/[slug]/page";

export const dynamic = "force-static"; // 静的書き出し: ビルド時に1回だけ作る（作り直しは1日4回のビルド）
export const dynamicParams = false;

export function generateStaticParams() {
  return AIRPODS_MODELS.map((model) => ({ slug: modelToSlug(model) }));
}

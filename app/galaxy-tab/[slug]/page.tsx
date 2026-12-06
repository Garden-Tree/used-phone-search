import { GALAXY_TAB_MODELS } from "@/lib/galaxyTabCatalog";
import { modelToSlug } from "@/lib/catalog";

// 中古Galaxy Tab の機種別ページ（2026-12-02〜）。中身は iPhone の機種別ページと共通（容量×ランクの表は iPad と同じ形。基本情報だけ Galaxy Tab の分岐）
export { default, generateMetadata } from "@/app/iphone/[slug]/page";

export const dynamic = "force-static"; // 静的書き出し: ビルド時に1回だけ作る（作り直しは1日4回のビルド）
export const dynamicParams = false;

export function generateStaticParams() {
  return GALAXY_TAB_MODELS.map((model) => ({ slug: modelToSlug(model) }));
}

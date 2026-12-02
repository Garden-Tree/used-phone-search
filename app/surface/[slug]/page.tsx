import { SURFACE_MODELS } from "@/lib/surfaceCatalog";
import { modelToSlug } from "@/lib/catalog";

// 中古Surface の機種別ページ（2026-12-02〜）。中身は iPhone・Mac の機種別ページと共通（メモリ／ストレージ × ランクの表と Surface 向け基本情報）
export { default, generateMetadata } from "@/app/iphone/[slug]/page";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return SURFACE_MODELS.map((model) => ({ slug: modelToSlug(model) }));
}

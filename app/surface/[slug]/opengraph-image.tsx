import { SURFACE_MODELS } from "@/lib/surfaceCatalog";
import { modelToSlug } from "@/lib/catalog";

// 中古Surface の機種別ページの OGP 画像。中身は iPhone・Mac と共通（最安値・ストレージ別の最安値入り）
export { default, size, contentType } from "@/app/iphone/[slug]/opengraph-image";

export const dynamic = "force-static";
export const dynamicParams = false;
export const alt = "中古Surfaceの最安値・価格比較";

export function generateStaticParams() {
  return SURFACE_MODELS.map((model) => ({ slug: modelToSlug(model) }));
}

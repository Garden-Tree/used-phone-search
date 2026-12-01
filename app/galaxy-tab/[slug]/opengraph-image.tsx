import { GALAXY_TAB_MODELS } from "@/lib/galaxyTabCatalog";
import { modelToSlug } from "@/lib/catalog";

// 中古Galaxy Tab の機種別ページの OGP 画像。中身は iPhone と共通（最安値・容量別の最安値入り）
export { default, size, contentType } from "@/app/iphone/[slug]/opengraph-image";

export const dynamic = "force-static"; // 静的書き出し: ビルド時に1回だけ作る（作り直しは1日4回のビルド）
export const dynamicParams = false;
export const alt = "中古Galaxy Tabの最安値・価格比較";

export function generateStaticParams() {
  return GALAXY_TAB_MODELS.map((model) => ({ slug: modelToSlug(model) }));
}

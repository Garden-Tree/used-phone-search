import { AIRPODS_MODELS } from "@/lib/airpodsCatalog";
import { modelToSlug } from "@/lib/catalog";

// 中古AirPods の機種別ページの OGP 画像。中身は iPhone・Watch と共通
export { default, size, contentType } from "@/app/iphone/[slug]/opengraph-image";

export const dynamic = "force-static";
export const dynamicParams = false;
export const alt = "中古AirPodsの最安値・価格比較";

export function generateStaticParams() {
  return AIRPODS_MODELS.map((model) => ({ slug: modelToSlug(model) }));
}

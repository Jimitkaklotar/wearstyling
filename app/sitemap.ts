import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/store";
import { siteUrl } from "@/lib/url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = siteUrl();
  const { products } = await getCatalog();
  return [{ url: site }, ...products.map((p) => ({ url: `${site}/earrings/${p.id}` }))];
}

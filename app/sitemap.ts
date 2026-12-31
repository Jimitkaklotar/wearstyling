import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const { products } = await getCatalog();
  return [{ url: site }, ...products.map((p) => ({ url: `${site}/earrings/${p.id}` }))];
}

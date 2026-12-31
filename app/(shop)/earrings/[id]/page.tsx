import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductView } from "@/components/shop/ProductView";
import { getCatalog } from "@/lib/store";
import { siteUrl } from "@/lib/url";

type Props = { params: Promise<{ id: string }> };
const find = async (params: Props["params"]) => {
  const { id } = await params;
  return (await getCatalog()).products.find((p) => p.id === id);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find(params);
  if (!p) return {};
  const description = p.description || `${p.name}, handmade by Wearstyling.`;
  return { title: p.name, description, openGraph: { title: p.name, description, images: p.image ? [p.image] : ["/share.jpg"] } };
}

export default async function ProductPage({ params }: Props) {
  const p = await find(params);
  if (!p) notFound();
  const site = siteUrl();
  const data = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description, brand: "Wearstyling",
    image: p.image ? new URL(p.image, site).href : undefined,
    offers: p.price ? { "@type": "Offer", price: p.price, priceCurrency: "INR", availability: `https://schema.org/${p.soldOut ? "OutOfStock" : "InStock"}` } : undefined,
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
      <ProductView key={p.id} product={p} />
    </>
  );
}

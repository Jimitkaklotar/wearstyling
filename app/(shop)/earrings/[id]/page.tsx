import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductView } from "@/components/shop/ProductView";
import { getCatalog } from "@/lib/store";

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
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const data = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description, brand: "Wearstyling",
    image: p.image ? new URL(p.image, site).href : undefined,
    offers: { "@type": "Offer", price: p.price, priceCurrency: "INR", availability: `https://schema.org/${p.soldOut ? "OutOfStock" : "InStock"}` },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
      <ProductView key={p.id} product={p} />
    </>
  );
}

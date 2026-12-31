"use client";
import Link from "next/link";
import { ProductCard } from "./ProductCard";
import { useShop } from "./ShopProvider";

export function Saved() {
  const { products, saved } = useShop();
  const list = products.filter((p) => saved.includes(p.id));
  return (
    <section className="section page"><div className="container">
      <h1>Pairs you&apos;re thinking about</h1>
      {list.length ? (
        <div className="grid">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      ) : (
        <p className="none">Nothing saved yet. Tap the heart on any pair to keep it here. <Link href="/#shop">See the earrings</Link></p>
      )}
</div></section>
  );
}

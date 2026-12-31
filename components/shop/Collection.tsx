"use client";
import Link from "next/link";
import { useMemo } from "react";
import { ProductCard } from "./ProductCard";
import { useShop } from "./ShopProvider";

export function Collection({ categories }: { categories: string[] }) {
  const { products, filter, setFilter, query, setQuery } = useShop();
  const chips = useMemo(() => ["All", ...categories.filter((c) => products.some((p) => p.categories.includes(c)))], [categories, products]);
  const q = query.trim().toLowerCase();
  const found = products.filter((p) => (filter === "All" || p.categories.includes(filter)) && `${p.name} ${p.categories.join(" ")} ${p.description}`.toLowerCase().includes(q));
  return (
    <section id="shop" className="section"><div className="container">
      <div className="head reveal"><h2>Latest creations</h2><p>Handmade in small batches, picked with a whole lot of love.</p></div>
      <div className="chips centre" role="group" aria-label="Filter earrings">
        {chips.map((c) => <button key={c} type="button" aria-pressed={filter === c} onClick={() => setFilter(c)}>{c === "All" ? "All the good stuff" : c}</button>)}
      </div>
      {found.length ? (
        <div className="grid">{found.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      ) : (
        <p className="none centre">No earrings match that. <button type="button" className="text-btn" onClick={() => { setQuery(""); setFilter("All"); }}>Show all earrings</button></p>
      )}
    </div></section>
  );
}

export function BestSellers() {
  const { products } = useShop();
  const best = products.filter((p) => p.bestSeller);
  if (!best.length) return null;
  return (
    <section id="best-loved" className="section"><div className="container">
      <div className="head reveal"><h2>Best sellers</h2><p>The pairs getting all the love.</p></div>
      <div className="grid">{best.slice(0, 8).map((p) => <ProductCard key={p.id} product={p} />)}</div>
      <p className="after"><Link className="btn ghost" href="/#shop">Explore every pair</Link></p>
    </div></section>
  );
}

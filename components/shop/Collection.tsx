"use client";
import Link from "next/link";
import { useMemo } from "react";
import { ProductCard } from "./ProductCard";
import { useShop } from "./ShopProvider";

export function Collection({ categories }: { categories: string[] }) {
  const { products, texts, filter, setFilter, query, setQuery } = useShop();
  const chips = useMemo(() => ["All", ...categories.filter((c) => products.some((p) => p.categories.includes(c)))], [categories, products]);
  const q = query.trim().toLowerCase();
  const found = products.filter((p) => (filter === "All" || p.categories.includes(filter)) && `${p.name} ${p.categories.join(" ")} ${p.description}`.toLowerCase().includes(q));
  return (
    <section id="shop" className="section"><div className="container">
      <div className="head reveal"><h2>{texts.shopTitle}</h2>{texts.shopText && <p>{texts.shopText}</p>}</div>
      <div className="chips centre" role="group" aria-label="Filter earrings">
        {chips.map((c) => <button key={c} type="button" aria-pressed={filter === c} onClick={() => setFilter(c)}>{c === "All" ? texts.shopAll : c}</button>)}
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
  const { products, texts } = useShop();
  const best = products.filter((p) => p.bestSeller);
  if (!best.length) return null;
  return (
    <section id="best-loved" className="section"><div className="container">
      <div className="head reveal"><h2>{texts.bestTitle}</h2>{texts.bestText && <p>{texts.bestText}</p>}</div>
      <div className="grid">{best.slice(0, 8).map((p) => <ProductCard key={p.id} product={p} />)}</div>
      <p className="after"><Link className="btn ghost" href="/#shop">{texts.bestButton}</Link></p>
    </div></section>
  );
}

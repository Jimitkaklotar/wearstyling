"use client";
import { useMemo, useState } from "react";
import { ProductCard } from "./ProductCard";
import { useShop } from "./ShopProvider";

export function Collection({ categories }: { categories: string[] }) {
  const { products, filter, setFilter } = useShop();
  const [query, setQuery] = useState("");
  const chips = useMemo(() => {
    const used = categories.filter((c) => products.some((p) => p.categories.includes(c)));
    return ["All", ...(products.some((p) => p.bestSeller) ? ["Best sellers"] : []), ...used];
  }, [categories, products]);
  const q = query.trim().toLowerCase();
  const found = products.filter(
    (p) =>
      (filter === "All" || (filter === "Best sellers" ? p.bestSeller : p.categories.includes(filter))) &&
      `${p.name} ${p.categories.join(" ")} ${p.description}`.toLowerCase().includes(q),
  );
  return (
    <section id="shop" className="shop"><div className="container">
      <div className="shop-head reveal">
        <h2>Find your next favourite pair</h2>
        <div className="shop-tools">
          <div className="chips" role="group" aria-label="Filter earrings">
            {chips.map((c) => (
              <button key={c} type="button" aria-pressed={filter === c} onClick={() => setFilter(c)}>{c}</button>
            ))}
          </div>
          <input type="search" placeholder="Search earrings" aria-label="Search earrings" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>
      {found.length ? (
        <div className="grid">
          {found.map((p) => <ProductCard key={p.id} product={p} />)}
          {!q && (
            <a className="card make" href="#studio">
              <span className="arch"><i /><i /><i /><b>Can&apos;t find your colour?</b></span>
              <h3>Design your own</h3>
              <span className="card-meta">Seven designs, any colour</span>
            </a>
          )}
        </div>
      ) : (
        <p className="none">
          No earrings match that.{" "}
          <button type="button" className="text-btn" onClick={() => { setQuery(""); setFilter("All"); }}>Show all earrings</button>
        </p>
      )}
</div></section>
  );
}

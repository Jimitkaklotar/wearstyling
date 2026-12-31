"use client";
import Link from "next/link";
import { formatPrice, type Product } from "@/lib/types";
import { HeartIcon } from "./icons";
import { pictureFallback, useShop } from "./ShopProvider";

export function ProductCard({ product: p }: { product: Product }) {
  const { saved, toggleSaved } = useShop();
  const on = saved.includes(p.id);
  const label = p.soldOut ? "Sold out" : p.bestSeller ? "Best seller" : p.tag;
  const low = Math.min(p.price, ...p.options.map((o) => o.price));
  return (
    <article className="card" data-off={p.soldOut}>
      <Link href={`/earrings/${p.id}`} className="card-link">
        <span className="arch" data-render={p.image.startsWith("/renders/")}>
          {p.image && <img src={p.image} alt="" loading="lazy" onError={pictureFallback(p.look)} />}
        </span>
        <h3>{p.name}</h3>
        <span className="card-meta">{p.options.length > 0 && low < p.price ? `from ${formatPrice(low)}` : formatPrice(p.price)}{label && <em>{label}</em>}</span>
      </Link>
      <button type="button" className="icon-btn heart" aria-pressed={on} aria-label={`Save ${p.name}`} onClick={() => toggleSaved(p.id)}><HeartIcon on={on} /></button>
    </article>
  );
}

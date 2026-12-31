"use client";
import Link from "next/link";
import { discount, formatPrice, type Product } from "@/lib/types";
import { HeartIcon } from "./icons";
import { pictureFallback, useShop } from "./ShopProvider";

export function ProductCard({ product: p }: { product: Product }) {
  const { saved, toggleSaved } = useShop();
  const on = saved.includes(p.id);
  const label = p.soldOut ? "Sold out" : p.bestSeller ? "★ Best seller" : p.tag;
  const low = Math.min(p.price, ...p.options.map((o) => o.price).filter(Boolean));
  const from = p.options.length > 0 && low < p.price;
  const off = from ? 0 : discount(p);
  return (
    <article className="card card-rise" data-off={p.soldOut}>
      <Link href={`/earrings/${p.id}`}>
        <span className="pic" data-render={p.image.startsWith("/renders/")}>
          {p.image && <img src={p.image} alt="" loading="lazy" onError={pictureFallback(p.look)} />}
          {label && <em>{label}</em>}
        </span>
        <h3>{p.name}</h3>
        <span className="card-price">{from ? `from ${formatPrice(low)}` : formatPrice(p.price)}{off > 0 && <><s>{formatPrice(p.was!)}</s><span className="off">{off}% off</span></>}</span>
      </Link>
      <button type="button" className="icon-btn heart" aria-pressed={on} aria-label={`Save ${p.name}`} onClick={() => toggleSaved(p.id)}><HeartIcon on={on} /></button>
    </article>
  );
}

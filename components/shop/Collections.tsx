"use client";
import { pictureFallback, useShop } from "./ShopProvider";

export function Collections({ categories }: { categories: string[] }) {
  const { products, setFilter, setQuery } = useShop();
  const list = categories.flatMap((name) => {
    const first = products.find((p) => p.categories.includes(name));
    return first ? [{ name, first }] : [];
  });
  if (!list.length) return null;
  return (
    <section id="collections" className="section"><div className="container">
      <div className="head reveal"><h2>Explore collections</h2><p>Pick a mood and meet your next favourite pair.</p></div>
      <div className="collections">
        {list.map(({ name, first }) => (
          <a key={name} href="#shop" className="collection card-rise" onClick={() => { setQuery(""); setFilter(name); }}>
            <span className="pic" data-render={first.image.startsWith("/renders/")}>{first.image && <img src={first.image} alt="" loading="lazy" onError={pictureFallback(first.look)} />}</span>
            <strong>{name}</strong>
            <span className="more">Browse the edit</span>
          </a>
        ))}
      </div>
    </div></section>
  );
}

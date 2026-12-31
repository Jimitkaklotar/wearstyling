"use client";
import { pictureFallback, useShop } from "./ShopProvider";
import { SwipeRow } from "./SwipeRow";

export function Collections({ categories }: { categories: string[] }) {
  const { products, texts, setFilter, setQuery } = useShop();
  const list = categories.flatMap((name) => {
    const first = products.find((p) => p.categories.includes(name));
    return first ? [{ name, first }] : [];
  });
  if (!list.length) return null;
  return (
    <section id="collections" className="section"><div className="container">
      <div className="head reveal"><h2>{texts.collectionsTitle}</h2>{texts.collectionsText && <p>{texts.collectionsText}</p>}</div>
      <SwipeRow className="collections" label={texts.collectionsTitle}>
        {list.map(({ name, first }) => (
          <a key={name} href="#shop" className="collection card-rise" onClick={() => { setQuery(""); setFilter(name); }}>
            <span className="pic" data-render={first.image.startsWith("/renders/")}>{first.image && <img src={first.image} alt="" loading="lazy" onError={pictureFallback(first.look)} />}</span>
            <strong>{name}</strong>
            <span className="more">{texts.collectionsLink}</span>
          </a>
        ))}
      </SwipeRow>
    </div></section>
  );
}

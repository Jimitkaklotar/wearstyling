"use client";
import { RENDER_FOR, useShop } from "./ShopProvider";

/** Tall panels, one per category. Choosing one filters the shop below. */
export function Moods({ categories }: { categories: string[] }) {
  const { products, setFilter } = useShop();
  const used = new Set<string>();
  const list = categories.flatMap((name) => {
    const inside = products.filter((p) => p.categories.includes(name));
    // Prefer an earring that no other panel shows, and one with a 3D picture
    const pick = inside.find((p) => p.look && p.bestSeller && !used.has(p.id)) ?? inside.find((p) => p.look) ?? inside[0];
    if (!pick) return [];
    used.add(pick.id);
    return [{ name, count: inside.length, image: pick.look ? `/renders/${RENDER_FOR[pick.look.design]}.webp` : pick.image, render: !!pick.look }];
  }).slice(0, 4);
  if (list.length < 2) return null;
  return (
    <section className="moods" data-scroll><div className="container">
      <h2 className="reveal">What are we dressing for?</h2>
      <div className="moods-row">
        {list.map((m) => (
          <a key={m.name} href="#shop" onClick={() => setFilter(m.name)} className="mood" data-render={m.render}>
            {m.image && <img src={m.image} alt="" loading="lazy" />}
            <strong>{m.name}</strong>
            <span>{m.count} {m.count === 1 ? "pair" : "pairs"}</span>
          </a>
        ))}
      </div>
</div></section>
  );
}

"use client";
import { useState } from "react";
import { discount, formatPrice, type Product } from "@/lib/types";
import { HeartIcon } from "./icons";
import { ProductCard } from "./ProductCard";
import { pictureFallback, useShop } from "./ShopProvider";
import { Stage } from "./Stage";

export function ProductView({ product: p }: { product: Product }) {
  const { add, saved, toggleSaved, products, say, site, hidden } = useShop();
  const [option, setOption] = useState("");
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const chosen = p.options.find((o) => o.name === option);
  const with3D = !hidden.includes("product3d");
  const photos = [chosen?.image || p.image, ...p.photos].filter((src) => src && !(with3D && p.look && src.startsWith("/renders/")));
  // A style with its own photo shows its own 3D, or none; other styles share the earring's 3D
  const shape = !with3D ? null : chosen?.model ? { model: chosen.model } : chosen?.image ? null : p.model ? { model: p.model } : p.look ? { look: p.look } : null;
  const [view, setView] = useState<number | "3d">(photos.length ? 0 : "3d");
  const in3D = view === "3d" && !!shape;
  const at = view === "3d" ? 0 : view;
  const on = saved.includes(p.id);
  const off = discount(p);
  const more = products.filter((x) => x.id !== p.id && x.categories.some((c) => p.categories.includes(c))).slice(0, 4);

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: p.name, url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        say("Link copied.");
      }
    } catch {
      /* the visitor closed the share sheet */
    }
  };

  return (
    <div className="product">
      <div className="product-top container">
        <div className="gallery">
          {in3D ? (
            <Stage {...shape} label={`3D preview of ${p.name}`} />
          ) : (
            <span className="arch big">{photos[at] && <img src={photos[at]} alt={`${p.name} earrings`} onError={pictureFallback(p.look)} />}</span>
          )}
          {(photos.length > 1 || (photos.length > 0 && shape)) && (
            <div className="thumbs">
              {photos.map((src, i) => (
                <button key={src + i} type="button" aria-label={`Photo ${i + 1}`} aria-pressed={!in3D && at === i} onClick={() => setView(i)}><img src={src} alt="" /></button>
              ))}
              {shape && <button type="button" className="see-3d" aria-pressed={in3D} onClick={() => setView("3d")}>See in 3D</button>}
            </div>
          )}
          {in3D && <p className="hint">This is a 3D preview. Your handmade pair may look slightly different.</p>}
        </div>

        <div className="buy">
          <h1>{p.name}</h1>
          <p className="price">{formatPrice(chosen?.price ?? p.price)}{!chosen && off > 0 && <><s>{formatPrice(p.was!)}</s><b className="off">{off}% off</b></>}</p>
          {p.description && <p className="lead">{p.description}</p>}
          {p.options.length > 0 && (
            <fieldset>
              <legend>Style</legend>
              <div className="chips">
                {["", ...p.options.map((o) => o.name)].map((n) => (
                  <button key={n} type="button" aria-pressed={option === n} onClick={() => { setOption(n); if (!in3D && photos.length) setView(0); }}>{n || "Original"}</button>
                ))}
              </div>
            </fieldset>
          )}
          {p.soldOut ? (
            <p className="sold">Sold out for now. Message us and we&apos;ll tell you if we can make another.</p>
          ) : (
            <>
              <label className="field">Special requests
                <textarea rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Can the beads be green instead?" />
              </label>
              <div className="buy-row">
                <div className="qty">
                  <button type="button" aria-label="One less" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
                  <span aria-live="polite">{qty}</span>
                  <button type="button" aria-label="One more" onClick={() => setQty(Math.min(99, qty + 1))}>+</button>
                </div>
                <button type="button" className="btn grow" onClick={() => { add({ id: p.id, option: option || undefined, qty, note: note.trim() }); setQty(1); setNote(""); }}>Add to bag</button>
              </div>
            </>
          )}
          <div className="row">
            <button type="button" className="text-btn" aria-pressed={on} onClick={() => toggleSaved(p.id)}><HeartIcon on={on} /> {on ? "Saved" : "Save"}</button>
            <button type="button" className="text-btn" onClick={share}>Share</button>
            <a className="text-btn" href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(`Hi Wearstyling! I'd like to customise ${p.name}.`)}`} target="_blank" rel="noopener noreferrer">Customise on WhatsApp</a>
          </div>
        </div>
      </div>
      {more.length > 0 && (
        <section className="section"><div className="container">
          <div className="head"><h2>You might also like</h2></div>
          <div className="grid">{more.map((x) => <ProductCard key={x.id} product={x} />)}</div>
</div></section>
      )}
    </div>
  );
}

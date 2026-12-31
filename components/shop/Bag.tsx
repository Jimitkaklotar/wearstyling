"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatPrice } from "@/lib/types";
import { CloseIcon } from "./icons";
import { useShop } from "./ShopProvider";

export function Bag() {
  const { lines, count, total, setQty, bagOpen, setBagOpen, orderText, site, say } = useShop();
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (bagOpen && !d.open) d.showModal();
    if (!bagOpen && d.open) d.close();
  }, [bagOpen]);

  const check = () => {
    if (name.trim()) return true;
    setError("Add your name so we know whose order it is.");
    field.current?.focus();
    return false;
  };
  const whatsapp = () => {
    if (check()) window.open(`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(orderText(name.trim()))}`, "_blank", "noopener");
  };
  // Instagram cannot reliably fill in a message, so the order is copied for pasting.
  const instagram = async () => {
    if (!check()) return;
    const copied = navigator.clipboard?.writeText(orderText(name.trim()));
    try {
      if (!copied) throw new Error();
      await copied;
      say("Order copied. Paste it into the Instagram chat.");
      window.open(`https://ig.me/m/${site.instagram}`, "_blank", "noopener");
    } catch {
      setError("Your browser blocked copying. Please order on WhatsApp instead.");
    }
  };

  return (
    <dialog ref={dialog} className="bag" aria-labelledby="bag-title" onClose={() => setBagOpen(false)} onClick={(e) => e.target === e.currentTarget && setBagOpen(false)}>
      <div className="bag-in">
        <div className="bag-top">
          <h2 id="bag-title">Your bag</h2>
          <button type="button" className="icon-btn" aria-label="Close bag" onClick={() => setBagOpen(false)}><CloseIcon /></button>
        </div>
        {lines.length === 0 ? (
          <div className="bag-empty">
            <p>Nothing here yet. Find a pair you love, or design your own.</p>
            <Link className="btn" href="/#shop" onClick={() => setBagOpen(false)}>See the earrings</Link>
          </div>
        ) : (
          <>
            <ul className="bag-lines">
              {lines.map((l) => (
                <li key={l.key} data-off={!l.available}>
                  <span className="bag-pic">{l.look ? <i style={{ background: `linear-gradient(135deg, ${l.look.primary} 50%, ${l.look.secondary} 50%)` }} /> : l.image && <img src={l.image} alt="" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />}</span>
                  <div>
                    <strong>{l.name}</strong>
                    {l.detail && <small>{l.detail}</small>}
                    {l.note && <small>Note: {l.note}</small>}
                    {l.available ? (
                      <div className="qty">
                        <button type="button" aria-label={`One less ${l.name}`} onClick={() => setQty(l.key, l.qty - 1)}>−</button>
                        <span>{l.qty}</span>
                        <button type="button" aria-label={`One more ${l.name}`} onClick={() => setQty(l.key, l.qty + 1)}>+</button>
                      </div>
                    ) : null}
                    <button type="button" className="text-btn" onClick={() => setQty(l.key, 0)}>Remove</button>
                  </div>
                  {l.available && <span className="bag-price">{formatPrice(l.price * l.qty)}</span>}
                </li>
              ))}
            </ul>
            {count > 0 && (
              <form className="bag-form" onSubmit={(e) => { e.preventDefault(); whatsapp(); }}>
                <p className="bag-total"><span>Estimated total</span><strong>{formatPrice(total)}</strong></p>
                <label htmlFor="buyer">Your name</label>
                <input id="buyer" ref={field} value={name} maxLength={60} autoComplete="name" aria-describedby="bag-error" aria-invalid={!!error} onChange={(e) => { setName(e.target.value); setError(""); }} />
                <p id="bag-error" className="error" role="alert">{error}</p>
                <button className="btn wide">Order on WhatsApp</button>
                <button type="button" className="btn ghost wide" onClick={instagram}>Copy order and open Instagram</button>
                <p className="hint">You don&apos;t pay here. We&apos;ll confirm your order in the chat.</p>
              </form>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import { DESIGN_NAMES, DESIGNS, METAL_NAMES, METALS, type Look, type Product } from "@/lib/types";
import { Stage } from "@/components/shop/Stage";
import { Photo, PhotoButton } from "./Photo";

const FIRST_LOOK: Look = { design: "jhumka", primary: "#e0337a", secondary: "#fbf3e6", metal: "gold" };

export function EarringEditor({ product, isNew, categories, onSave, onDelete, onClose }: {
  product: Product; isNew: boolean; categories: string[]; onSave: (p: Product) => void; onDelete: () => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [p, setP] = useState(product);
  const set = (change: Partial<Product>) => setP((old) => ({ ...old, ...change }));
  const setLook = (change: Partial<Look>) => setP((old) => ({ ...old, look: { ...(old.look ?? FIRST_LOOK), ...change } }));
  useEffect(() => { dialog.current?.showModal(); }, []);
  const close = () => {
    if (JSON.stringify(p) === JSON.stringify(product) || confirm("Close without keeping these changes?")) onClose();
  };

  return (
    <dialog ref={dialog} className="editor" aria-labelledby="editor-title" onCancel={(e) => { e.preventDefault(); close(); }}>
      <form onSubmit={(e) => { e.preventDefault(); onSave(p); }}>
        <header><h2 id="editor-title">{isNew ? "New earring" : p.name || "Earring"}</h2><button type="button" className="text-btn" onClick={close}>Close</button></header>

        <div className="m-two">
          <label className="field">Name<input required maxLength={80} value={p.name} onChange={(e) => set({ name: e.target.value })} /></label>
          <label className="field">Price ₹<input required type="number" min={0} max={1000000} step={1} value={Number.isNaN(p.price) ? "" : p.price} onChange={(e) => set({ price: e.target.valueAsNumber })} /></label>
        </div>
        <label className="field">Description<textarea rows={3} maxLength={1000} value={p.description} onChange={(e) => set({ description: e.target.value })} /></label>

        <fieldset><legend>Categories</legend>
          <div className="chips">{categories.map((c) => (
            <button key={c} type="button" aria-pressed={p.categories.includes(c)} onClick={() => set({ categories: p.categories.includes(c) ? p.categories.filter((x) => x !== c) : [...p.categories, c] })}>{c}</button>
          ))}</div>
        </fieldset>

        <div className="m-checks">
          <label><input type="checkbox" checked={p.bestSeller} onChange={(e) => set({ bestSeller: e.target.checked })} /> Best seller</label>
          <label><input type="checkbox" checked={p.soldOut} onChange={(e) => set({ soldOut: e.target.checked })} /> Sold out</label>
        </div>
        <label className="field">Small label (optional)<input maxLength={30} placeholder="New" value={p.tag} onChange={(e) => set({ tag: e.target.value })} /></label>

        <fieldset><legend>Photos</legend>
          <div className="m-photos">
            <Photo label="Main photo" value={p.image} onChange={(image) => set({ image })} />
            {p.photos.map((src, i) => <Photo key={src} label={`Photo ${i + 2}`} value={src} onChange={(url) => set({ photos: url ? p.photos.map((x, j) => (j === i ? url : x)) : p.photos.filter((_, j) => j !== i) })} />)}
          </div>
          <PhotoButton label="Add more photos" many onDone={(urls) => setP((old) => ({ ...old, photos: [...old.photos, ...urls].slice(0, 12) }))} />
        </fieldset>

        <fieldset><legend>Options, like a colour or finish</legend>
          {p.options.map((o, i) => {
            const edit = (change: Partial<typeof o>) => setP((old) => ({ ...old, options: old.options.map((x, j) => (j === i ? { ...x, ...change } : x)) }));
            return (
              <div key={i} className="m-option">
                <label className="field">Name<input required maxLength={40} value={o.name} onChange={(e) => edit({ name: e.target.value })} /></label>
                <label className="field">Price ₹<input required type="number" min={0} max={1000000} step={1} value={Number.isNaN(o.price) ? "" : o.price} onChange={(e) => edit({ price: e.target.valueAsNumber })} /></label>
                <Photo label="Photo" value={o.image} onChange={(image) => edit({ image })} />
                <button type="button" className="text-btn" onClick={() => set({ options: p.options.filter((_, j) => j !== i) })}>Delete option</button>
              </div>
            );
          })}
          {p.options.length < 12 && <button type="button" className="m-btn" onClick={() => set({ options: [...p.options, { name: "", price: p.price, image: "" }] })}>Add an option</button>}
        </fieldset>

        <fieldset><legend>3D preview</legend>
          <label className="m-check"><input type="checkbox" checked={!!p.look} onChange={(e) => set({ look: e.target.checked ? (product.look ?? FIRST_LOOK) : null })} /> Show this earring in 3D</label>
          {p.look && (
            <div className="m-look">
              <Stage look={p.look} label="3D preview" />
              <div>
                <label className="field">Design<select value={p.look.design} onChange={(e) => setLook({ design: e.target.value as Look["design"] })}>{DESIGNS.map((d) => <option key={d} value={d}>{DESIGN_NAMES[d]}</option>)}</select></label>
                <label className="field">Metal<select value={p.look.metal} onChange={(e) => setLook({ metal: e.target.value as Look["metal"] })}>{METALS.map((m) => <option key={m} value={m}>{METAL_NAMES[m]}</option>)}</select></label>
                <label className="m-colour"><input type="color" value={p.look.primary} onChange={(e) => setLook({ primary: e.target.value })} /> Main colour</label>
                <label className="m-colour"><input type="color" value={p.look.secondary} onChange={(e) => setLook({ secondary: e.target.value })} /> Second colour</label>
                <label className="m-check"><input type="checkbox" checked={!!p.look.mixed} onChange={(e) => setLook({ mixed: e.target.checked })} /> Mismatched pair</label>
              </div>
            </div>
          )}
        </fieldset>

        <footer>
          {!isNew && <button type="button" className="text-btn danger" onClick={() => confirm(`Delete ${p.name}? It leaves the shop when you save.`) && onDelete()}>Delete earring</button>}
          <button className="btn">Done</button>
        </footer>
      </form>
    </dialog>
  );
}

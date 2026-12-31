"use client";
import { useEffect, useState } from "react";
import { formatPrice, type Catalog, type Product } from "@/lib/types";
import { SECTIONS, TEXT_GROUPS, type SectionKey, type TEXT_FIELDS, type TextKey } from "@/lib/texts";
import { EarringEditor } from "./EarringEditor";
import { LookEditor } from "./LookEditor";
import { Photo, PhotoButton } from "./Photo";
import { Start } from "./Start";

const TABS = ["Start", "Earrings", "Categories", "Photos and reviews", "Page text", "3D and sections", "Shop details"] as const;

const slug = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "earring";
function freeId(name: string, products: Product[]) {
  const base = slug(name);
  let id = base;
  for (let n = 2; products.some((p) => p.id === id); n++) id = `${base}-${n}`;
  return id;
}
const blank = (categories: string[]): Product => ({
  id: "", name: "", price: 499, categories: categories.slice(0, 1), description: "", image: "", photos: [], tag: "New", bestSeller: false, soldOut: false, options: [], look: null,
});

export function Manager({ initial, storage }: { initial: Catalog; storage: "database" | "folder" | "none" }) {
  const [saved, setSaved] = useState(initial);
  const [shop, setShop] = useState(initial);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Start");
  const [editing, setEditing] = useState<Product | null>(null);
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState("");
  const [bulk, setBulk] = useState({ price: 499, category: initial.categories[0] ?? "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  const changed = shop !== saved && JSON.stringify(shop) !== JSON.stringify(saved);

  const edit = (change: Partial<Catalog>) => { setShop((s) => ({ ...s, ...change })); setMessage(null); };
  const site = (change: Partial<Catalog["site"]>) => { setShop((s) => ({ ...s, site: { ...s.site, ...change } })); setMessage(null); };

  useEffect(() => {
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [changed]);

  async function save() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/catalog", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(shop) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setSaved(body);
      setShop(body);
      setMessage({ text: "Saved. Your shop is up to date." });
    } catch (e) {
      setMessage({ text: (e as Error).message || "Your changes were not saved. Please try again.", bad: true });
    }
    setBusy(false);
  }
  async function signOut() {
    if (changed && !confirm("You have changes that are not saved. Sign out anyway?")) return;
    await fetch("/api/session", { method: "DELETE" });
    setSaved(shop); // no "unsaved changes" warning after choosing to leave
    setTimeout(() => location.reload());
  }

  function keep(p: Product) {
    const isNew = !p.id;
    const next = isNew ? { ...p, id: freeId(p.name, shop.products) } : p;
    edit({ products: isNew ? [next, ...shop.products] : shop.products.map((x) => (x.id === p.id ? next : x)) });
    setEditing(null);
  }
  function move(id: string, by: number) {
    const list = [...shop.products];
    const from = list.findIndex((p) => p.id === id);
    const to = from + by;
    if (to < 0 || to >= list.length) return;
    [list[from], list[to]] = [list[to], list[from]];
    edit({ products: list });
  }
  function addMany(urls: string[], names: string[]) {
    setShop((s) => {
      const products = [...s.products];
      urls.forEach((image, i) => {
        const name = names[i].replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim().slice(0, 80) || "New earring";
        products.unshift({ ...blank([]), id: freeId(name, products), name, image, price: bulk.price || 0, categories: bulk.category ? [bulk.category] : [] });
      });
      return { ...s, products };
    });
    setMessage(null);
  }
  function rename(old: string) {
    const name = prompt("New name for this category", old)?.trim();
    if (!name || name === old) return;
    if (shop.categories.includes(name)) return setMessage({ text: `"${name}" already exists.`, bad: true });
    const swap = (c: string) => (c === old ? name : c);
    edit({ categories: shop.categories.map(swap), products: shop.products.map((p) => ({ ...p, categories: p.categories.map(swap) })) });
  }
  function removeCategory(name: string) {
    const n = shop.products.filter((p) => p.categories.includes(name)).length;
    if (!confirm(n ? `Delete "${name}"? ${n} ${n === 1 ? "earring stays" : "earrings stay"} in the shop without it.` : `Delete "${name}"?`)) return;
    edit({ categories: shop.categories.filter((c) => c !== name), products: shop.products.map((p) => ({ ...p, categories: p.categories.filter((c) => c !== name) })) });
  }
  function addCategory() {
    const name = prompt("Name of the new category")?.trim();
    if (!name) return;
    if (shop.categories.includes(name)) return setMessage({ text: `"${name}" already exists.`, bad: true });
    edit({ categories: [...shop.categories, name] });
  }

  const q = query.trim().toLowerCase();
  const found = shop.products.filter((p) => p.name.toLowerCase().includes(q) && (!only || p.categories.includes(only)));

  return (
    <div className="manager">
      <aside>
        <p className="wordmark">{shop.texts.shopName}</p>
        <nav aria-label="Manager">{TABS.map((t) => <button key={t} type="button" aria-current={tab === t ? "page" : undefined} onClick={() => setTab(t)}>{t}</button>)}</nav>
        <div className="m-foot"><a href="/" target="_blank" rel="noopener">View shop</a><button type="button" onClick={signOut}>Sign out</button></div>
      </aside>

      <main>
        <h1>{tab}</h1>
        {storage === "none" && <p className="m-warn" role="alert">This site has no database yet, so nothing can be saved. Add <code>MONGODB_URI</code> in Vercel under Settings, Environment Variables, then redeploy.</p>}

        {tab === "Start" && <Start shop={shop} open={setTab} onDeleteDrawings={() => edit({ products: shop.products.filter((p) => p.image && !p.image.startsWith("/renders/")) })} />}

        {tab === "Earrings" && (
          <>
            <div className="m-bar">
              <input type="search" aria-label="Search earrings" placeholder="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} />
              <select aria-label="Category" value={only} onChange={(e) => setOnly(e.target.value)}><option value="">All categories</option>{shop.categories.map((c) => <option key={c}>{c}</option>)}</select>
              <button type="button" className="btn" onClick={() => setEditing(blank(shop.categories))}>Add earring</button>
            </div>
            <details className="m-bulk">
              <summary>Add many at once</summary>
              <p>Every photo becomes one earring, named after its file. You can edit each one afterwards.</p>
              <div className="m-bar">
                <label className="field">Price ₹<input type="number" min={0} value={Number.isNaN(bulk.price) ? "" : bulk.price} onChange={(e) => setBulk({ ...bulk, price: e.target.valueAsNumber })} /></label>
                <label className="field">Category<select value={bulk.category} onChange={(e) => setBulk({ ...bulk, category: e.target.value })}><option value="">None</option>{shop.categories.map((c) => <option key={c}>{c}</option>)}</select></label>
                <PhotoButton label="Choose photos" many onDone={addMany} />
              </div>
            </details>
            {found.length === 0 && <p className="none">{shop.products.length ? "No earrings match that search." : "No earrings yet. Add your first one."}</p>}
            <ul className="m-list">
              {found.map((p) => (
                <li key={p.id}>
                  <button type="button" className="m-row" onClick={() => setEditing(p)}>
                    <span className="bag-pic">{p.image && <img src={p.image} alt="" loading="lazy" />}</span>
                    <span><strong>{p.name}</strong><small>{p.categories.join(", ") || "No category"}</small></span>
                    <span className="m-flags">{p.soldOut && <em>Sold out</em>}{p.bestSeller && <em>Best seller</em>}{(!p.image || p.image.startsWith("/renders/")) && <em className="m-need">Needs photo</em>}</span>
                    <b>{formatPrice(p.price)}</b>
                  </button>
                  {!q && !only && <span className="m-move"><button type="button" aria-label={`Move ${p.name} up`} disabled={shop.products[0].id === p.id} onClick={() => move(p.id, -1)}>↑</button><button type="button" aria-label={`Move ${p.name} down`} disabled={shop.products[shop.products.length - 1].id === p.id} onClick={() => move(p.id, 1)}>↓</button></span>}
                </li>
              ))}
            </ul>
          </>
        )}

        {tab === "Categories" && (
          <>
            <p className="lead">Groups that shoppers use to filter your earrings.</p>
            <ul className="m-list">{shop.categories.map((c) => {
              const n = shop.products.filter((p) => p.categories.includes(c)).length;
              return <li key={c} className="m-cat"><strong>{c}</strong><small>{n} {n === 1 ? "earring" : "earrings"}</small><button type="button" className="text-btn" onClick={() => rename(c)}>Rename</button><button type="button" className="text-btn danger" onClick={() => removeCategory(c)}>Delete</button></li>;
            })}</ul>
            <button type="button" className="btn" onClick={addCategory}>Add category</button>
          </>
        )}

        {tab === "Photos and reviews" && (
          <>
            <div className="m-photos">
              <Photo label="Logo" value={shop.site.logo} onChange={(logo) => site({ logo })} />
              <Photo label="Our story photo" value={shop.site.storyPhoto} onChange={(storyPhoto) => site({ storyPhoto })} />
            </div>
            <h2>How to customise</h2>
            <p className="hint">The three example pictures. Without your own photos, the shop shows drawings.</p>
            <div className="m-photos">
              <Photo label="1. Design" value={shop.site.customDesign} onChange={(customDesign) => site({ customDesign })} />
              <Photo label="2. Outfit" value={shop.site.customOutfit} onChange={(customOutfit) => site({ customOutfit })} />
              <Photo label="3. Matching pair" value={shop.site.customResult} onChange={(customResult) => site({ customResult })} />
            </div>
            <h2>Customer reviews</h2>
            <p className="hint">Type in what real customers told you, with their permission. Shoppers see these one after another, in a loop.</p>
            <ul className="m-reviews">{shop.messages.map((m, i) => {
              const put = (change: Partial<typeof m>) => edit({ messages: shop.messages.map((x, j) => (j === i ? { ...x, ...change } : x)) });
              return (
                <li key={i}>
                  <label className="field">Customer name<input maxLength={60} value={m.name} onChange={(e) => put({ name: e.target.value })} /></label>
                  <label className="field">Their message<textarea rows={2} maxLength={500} value={m.text} onChange={(e) => put({ text: e.target.value })} /></label>
                  <button type="button" className="text-btn danger" onClick={() => edit({ messages: shop.messages.filter((_, j) => j !== i) })}>Delete</button>
                </li>
              );
            })}</ul>
            {shop.messages.length < 40 && <button type="button" className="m-btn" onClick={() => edit({ messages: [...shop.messages, { name: "", text: "" }] })}>Write a review</button>}
            <p className="hint m-gap">Or add screenshots of messages. Cover names and phone numbers first.</p>
            <div className="m-photos">{shop.reviews.map((src, i) => <Photo key={src} label={`Review ${i + 1}`} value={src} onChange={(url) => edit({ reviews: url ? shop.reviews.map((x, j) => (j === i ? url : x)) : shop.reviews.filter((_, j) => j !== i) })} />)}</div>
            <PhotoButton label="Add screenshots" many onDone={(urls) => setShop((s) => ({ ...s, reviews: [...s.reviews, ...urls].slice(0, 40) }))} />
            <h2>Social gallery</h2>
            <p className="hint">Photos for the "Our social gallery" section, each with a short caption.</p>
            <div className="m-photos">{shop.gallery.map((g, i) => (
              <div key={g.image}>
                <Photo label={`Photo ${i + 1}`} value={g.image} onChange={(url) => edit({ gallery: url ? shop.gallery.map((x, j) => (j === i ? { ...x, image: url } : x)) : shop.gallery.filter((_, j) => j !== i) })} />
                <input aria-label={`Caption ${i + 1}`} placeholder="Caption (optional)" maxLength={80} value={g.caption} onChange={(e) => edit({ gallery: shop.gallery.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)) })} />
              </div>
            ))}</div>
            <PhotoButton label="Add photos" many onDone={(urls) => setShop((s) => ({ ...s, gallery: [...s.gallery, ...urls.map((image) => ({ image, caption: "" }))].slice(0, 24) }))} />
          </>
        )}

        {tab === "Page text" && (
          <>
            <p className="lead">Every other line on the shop. Fields marked optional can be left empty to hide that line.</p>
            {Object.entries(TEXT_GROUPS).map(([group, fields]) => (
              <details key={group} className="m-text">
                <summary>{group}</summary>
                <div className="m-form">
                  {(Object.entries(fields) as [TextKey, (typeof TEXT_FIELDS)[TextKey]][]).map(([key, field]) => {
                    const props = { maxLength: field.max ?? 160, value: shop.texts[key], placeholder: field.optional ? "" : field.text, onChange: (e: { target: { value: string } }) => edit({ texts: { ...shop.texts, [key]: e.target.value } }) };
                    return <label key={key} className="field">{field.label}{field.optional ? " (optional)" : ""}{field.long ? <textarea rows={2} {...props} /> : <input {...props} />}</label>;
                  })}
                </div>
              </details>
            ))}
          </>
        )}

        {tab === "3D and sections" && (
          <>
            <h2>Left 3D earrings</h2>
            <LookEditor look={shop.hero.left} onChange={(left) => edit({ hero: { ...shop.hero, left } })} />
            <h2>Right 3D earrings</h2>
            <LookEditor look={shop.hero.right} onChange={(right) => edit({ hero: { ...shop.hero, right } })} />
            <h2>Sections on the home page</h2>
            <p className="hint">Untick a section to hide it and its menu link.</p>
            <div className="m-sections">{(Object.entries(SECTIONS) as [SectionKey, string][]).map(([key, name]) => (
              <label key={key} className="m-check"><input type="checkbox" checked={!shop.hidden.includes(key)} onChange={(e) => edit({ hidden: e.target.checked ? shop.hidden.filter((h) => h !== key) : [...shop.hidden, key] })} /> {name}</label>
            ))}</div>
          </>
        )}

        {tab === "Shop details" && (
          <div className="m-form">
            <label className="field">Messages at the top of every page, one per line<textarea rows={4} maxLength={600} value={shop.site.announcement} onChange={(e) => site({ announcement: e.target.value })} /></label>
            <label className="field">Main heading<input maxLength={80} value={shop.site.heroTitle} onChange={(e) => site({ heroTitle: e.target.value })} /></label>
            <label className="field">Text under the main heading (optional)<textarea rows={2} maxLength={240} value={shop.site.heroText} onChange={(e) => site({ heroText: e.target.value })} /></label>
            <label className="field">Our story heading<input maxLength={80} value={shop.site.storyTitle} onChange={(e) => site({ storyTitle: e.target.value })} /></label>
            <label className="field">Our story<textarea rows={7} maxLength={2000} value={shop.site.storyText} onChange={(e) => site({ storyText: e.target.value })} /></label>
            <label className="field">WhatsApp number, with country code<input inputMode="tel" maxLength={20} value={shop.site.whatsapp} onChange={(e) => site({ whatsapp: e.target.value })} /></label>
            <label className="field">Instagram name<input maxLength={31} value={shop.site.instagram} onChange={(e) => site({ instagram: e.target.value })} /></label>
          </div>
        )}
      </main>

      <div className="m-save" data-on={changed || !!message}>
        <p role="status" className={message?.bad ? "error" : ""}>{message?.text ?? (changed ? "You have changes that are not saved." : "")}</p>
        {changed && <><button type="button" className="text-btn" disabled={busy} onClick={() => confirm("Undo every change since your last save?") && (setShop(saved), setMessage(null))}>Undo all</button><button type="button" className="btn" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save my shop"}</button></>}
      </div>

      {editing && <EarringEditor key={editing.id || "new"} product={editing} isNew={!editing.id} show3D={!shop.hidden.includes("product3d")} categories={shop.categories} onSave={keep} onClose={() => setEditing(null)}
        onDelete={() => { edit({ products: shop.products.filter((p) => p.id !== editing.id) }); setEditing(null); }} />}
    </div>
  );
}

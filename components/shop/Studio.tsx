"use client";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { drawSmall, mainColours } from "@/lib/colours";
import { DESIGN_NAMES, DESIGNS, METAL_NAMES, METALS, formatPrice, type Catalog, type Look } from "@/lib/types";
import { CameraIcon } from "./icons";
import { RENDER_FOR, useShop } from "./ShopProvider";
import { Stage } from "./Stage";

export function Studio({ studio }: { studio: Catalog["studio"] }) {
  const { add } = useShop();
  const [look, setLook] = useState<Look>({ design: "jhumka", primary: "#0f7f86", secondary: "#f0ac1f", metal: "gold" });
  const [part, setPart] = useState<"primary" | "secondary">("primary");
  const [found, setFound] = useState<string[]>([]);
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const set = (change: Partial<Look>) => setLook((l) => ({ ...l, ...change }));

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);

  // "Try your colours" on a product page arrives as /?design=leaf#studio
  useEffect(() => {
    const wanted = new URLSearchParams(location.search).get("design");
    const design = DESIGNS.find((d) => d === wanted);
    if (design) set({ design });
  }, []);

  async function match(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    try {
      const { canvas, ctx } = await drawSmall(file, 96);
      const colours = mainColours(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
      if (!colours.length) throw new Error();
      setFound(colours);
      setPhoto(URL.createObjectURL(file));
      set({ primary: colours[0], secondary: colours[1] ?? "#fbf3e6" });
    } catch {
      setError("We couldn't open that photo. Try a JPG or PNG.");
    }
  }

  const swatch = (hex: string, name: string) => (
    <button key={name + hex} type="button" className="swatch" style={{ background: hex }} title={name} aria-label={name} aria-pressed={look[part].toLowerCase() === hex.toLowerCase()} onClick={() => set({ [part]: hex })} />
  );

  return (
    <section id="studio" className="studio" data-scroll>
      <div className="studio-in container">
        <div className="studio-stage"><Stage look={look} label={`3D preview of ${DESIGN_NAMES[look.design]} earrings in your colours`} /></div>
        <div className="studio-form">
          <h2 className="reveal">Bring the outfit. We&apos;ll match it.</h2>
          <div className="match">
            <p className="lead">Add a photo of what you&apos;re wearing and we&apos;ll pull the colours from it, or choose your own.</p>
            <button type="button" className="btn" onClick={() => input.current?.click()}><CameraIcon /> {photo ? "Try another outfit" : "Match my outfit"}</button>
            <input ref={input} type="file" accept="image/*" hidden onChange={match} />
            {photo && <img src={photo} alt="Your outfit" />}
          </div>
          {photo && <p className="hint">Your photo stays on this device. You can send it to us in the chat.</p>}
          <p className="error" role="alert">{error}</p>

          <fieldset className="designs">
            <legend>Design</legend>
            {DESIGNS.map((d) => (
              <label key={d}>
                <input type="radio" name="design" checked={look.design === d} onChange={() => set({ design: d })} />
                <img src={`/renders/${RENDER_FOR[d]}.webp`} alt="" loading="lazy" />
                <span>{DESIGN_NAMES[d]}</span>
              </label>
            ))}
          </fieldset>

          <fieldset>
            <legend>Colours</legend>
            <div className="parts">
              {(["primary", "secondary"] as const).map((k) => (
                <button key={k} type="button" aria-pressed={part === k} onClick={() => setPart(k)}>
                  <i style={{ background: look[k] }} />{k === "primary" ? "Main colour" : "Second colour"}
                </button>
              ))}
            </div>
            {found.length > 0 && <div className="swatches"><span>From your outfit</span>{found.map((h, i) => swatch(h, `Outfit colour ${i + 1}`))}</div>}
            <div className="swatches">
              {studio.colours.map((c) => swatch(c.hex, c.name))}
              <label className="swatch any" title="Any colour"><input type="color" aria-label="Any colour" value={look[part]} onChange={(e) => set({ [part]: e.target.value })} /></label>
            </div>
          </fieldset>

          <fieldset>
            <legend>Metal</legend>
            <div className="chips">
              {METALS.map((m) => <button key={m} type="button" aria-pressed={look.metal === m} onClick={() => set({ metal: m })}>{METAL_NAMES[m]}</button>)}
              <button type="button" aria-pressed={!!look.mixed} onClick={() => set({ mixed: !look.mixed })}>Mismatched pair</button>
            </div>
          </fieldset>

          <label className="field"><span>Anything else we should know?</span>
            <textarea rows={1} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="A little shorter, for a wedding on the 12th…" />
          </label>

          <div className="studio-buy">
            <p><strong>{formatPrice(studio.price)}</strong><span>Estimated. We confirm it in the chat.</span></p>
            <button type="button" className="btn" onClick={() => { add({ look, qty: 1, note: note.trim() }); setNote(""); }}>Add my design to bag</button>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Stage } from "@/components/shop/Stage";
import { eraseArea, findShape, soften, tidy } from "@/lib/cutout";
import { grabCut, type Box } from "@/lib/grabcut";
import { drawSmall } from "@/lib/shrink";
import { thin, tidyOutline } from "@/lib/solid";
import { BEADS, type Model, type Parts } from "@/lib/types";
import { uploadBlob } from "./upload";

type Tool = "crop" | "erase" | "restore" | "round" | "mirror" | "beads";
type Mark = { type: "round" | "mirror" | "beads"; kind: BeadKind; size: number; line: [number, number][] };
type BeadKind = Parts["beads"][number]["kind"];
const TOOLS: [Tool, string][] = [["crop", "Box"], ["erase", "Erase"], ["restore", "Bring back"], ["round", "Round part"], ["mirror", "Mirror"], ["beads", "Beads"]];
const HELP: Record<Tool, string> = {
  crop: "Drag a box around one earring, close to its edges.",
  erase: "Tap a leftover area to remove it, or paint over small bits.",
  restore: "Paint over a missing part of the earring.",
  round: "Draw around a bell. It becomes round on every side.",
  mirror: "Draw around the glass. It will reflect light.",
  beads: "Draw along a row of pearls, stones or wire, or tap a single one. Match the size first. Across the foot of a bell, the row goes all the way around.",
};

/** Copies part of a photo, no larger than `size` on its long side. */
function part(from: HTMLCanvasElement, b: Box, size: number) {
  const s = Math.min(1, size / Math.max(b.w, b.h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(b.w * s));
  c.height = Math.max(1, Math.round(b.h * s));
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(from, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height);
  return ctx.getImageData(0, 0, c.width, c.height);
}

/** Turns an earring photo into a 3D model, all in this browser. */
export function ModelMaker({ photo, model, onChange }: { photo: string; model: Model | null; onChange: (model: Model | null) => void }) {
  /** The whole photo, large, and the part around the box that the cut-out learns from. */
  const whole = useRef<HTMLCanvasElement | null>(null);
  const area = useRef<{ img: ImageData; box: Box } | null>(null);
  const view = useRef<Box>({ x: 0, y: 0, w: 1, h: 1 });
  const start0 = useRef({ x: 0, y: 0, moved: false });
  const [photoIn, setPhotoIn] = useState<ImageData | null>(null);
  const [first, setFirst] = useState<ImageData | null>(null);
  const [cut, setCut] = useState({ strength: 42, gaps: false });
  const [pair, setPair] = useState(false);
  const [depth, setDepth] = useState(0.45);
  const [tool, setTool] = useState<Tool>("crop");
  const [brush, setBrush] = useState(24);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const shape = useRef<Uint8ClampedArray>(new Uint8ClampedArray());
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const result = useRef<Blob | null>(null);
  const later = useRef<ReturnType<typeof setTimeout>>(undefined);
  const past = useRef<{ shape: Uint8ClampedArray; marks: Mark[] }[]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [drawing, setDrawing] = useState<[number, number][]>([]);
  const [kind, setKind] = useState<BeadKind>("pearl");
  const [trim, setTrim] = useState({ x: 0, y: 0, h: 1 });
  const [steps, setSteps] = useState(0);
  const [dirty, setDirty] = useState(false);
  useEffect(() => () => clearTimeout(later.current), []);
  const [warn, setWarn] = useState("");

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function open(get: () => Promise<Blob>) {
    setError("");
    setBusy("Opening the photo…");
    try {
      const { canvas: big } = await drawSmall(await get(), 2600);
      whole.current = big;
      area.current = null;
      setTool("crop");
      view.current = { x: 0, y: 0, w: big.width, h: big.height };
      const data = part(big, { x: 0, y: 0, w: big.width, h: big.height }, 900);
      setFirst(data);
      setMarks([]);
      setPhotoIn(data);
    } catch {
      setError("That photo could not be opened. Use a JPG, PNG or WebP photo.");
    }
    setBusy("");
  }

  const paint = () => {
    const c = canvas.current;
    if (!c || !photoIn) return;
    const view = new ImageData(new Uint8ClampedArray(photoIn.data), photoIn.width, photoIn.height);
    for (let i = 0; i < shape.current.length; i++) if (!shape.current[i]) view.data[i * 4 + 3] = 45;
    c.getContext("2d")!.putImageData(view, 0, 0);
  };

  /** Saves the cut-out, trimmed to the earring, for the preview and the upload. */
  const finish = () => {
    if (!photoIn) return;
    const { width: w, height: h } = photoIn;
    const alpha = soften(shape.current, w, h);
    let [x0, y0, x1, y1, area, edge] = [w, h, -1, -1, 0, 0];
    for (let i = 0; i < alpha.length; i++) if (alpha[i] > 128) {
      const x = i % w, y = (i - x) / w;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      area++;
      if (x < 2 || y < 2 || x > w - 3 || y > h - 3) edge++;
    }
    result.current = null;
    if (area < 200) { setPreview(""); setWarn("Nothing is left. Lower the background removal, or bring parts back."); return; }
    setWarn(area > w * h * 0.8 || edge > (w + h) * 0.25 ? "Some background may still be in the picture. Draw a box around one earring." : "");
    const full = new ImageData(new Uint8ClampedArray(photoIn.data), w, h);
    for (let i = 0; i < alpha.length; i++) full.data[i * 4 + 3] = alpha[i];
    const c = document.createElement("canvas");
    c.width = x1 - x0 + 1;
    c.height = y1 - y0 + 1;
    c.getContext("2d")!.putImageData(full, -x0, -y0);
    c.toBlob((blob) => {
      if (!blob) return;
      setTrim({ x: x0, y: y0, h: c.height });
      result.current = blob;
      setPreview(URL.createObjectURL(blob));
    }, "image/webp", 0.9);
  };

  useEffect(() => {
    if (!photoIn) return;
    const from = area.current;
    if (from) setBusy("Cutting out the earring…");
    const wait = setTimeout(() => {
      if (from) {
        const { img, box: b } = from;
        const all = grabCut(img, b, (42 - cut.strength) / 45);
        const { width: w, height: h } = photoIn;
        const mine = new Uint8ClampedArray(w * h);
        for (let y = 0; y < h; y++) mine.set(all.subarray((y + b.y) * img.width + b.x, (y + b.y) * img.width + b.x + w), y * w);
        shape.current = tidy(mine, w, h, !cut.gaps);
      } else shape.current = findShape(photoIn, cut);
      past.current = [];
      setSteps(0);
      paint();
      finish();
      setBusy("");
    }, 120);
    return () => clearTimeout(wait);
    // paint and finish read the values above
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photoIn, cut]);

  const tracing = tool === "round" || tool === "mirror" || tool === "beads";
  const flat = (line: [number, number][]) => line.flatMap(([x, y]) => [Math.round(((x - trim.x) / trim.h) * 1e4) / 1e4, Math.round(((y - trim.y) / trim.h) * 1e4) / 1e4]);
  const parts: Parts = {
    mirrors: marks.filter((m) => m.type === "mirror").map((m) => flat(m.line)),
    rounds: marks.filter((m) => m.type === "round").map((m) => flat(m.line)),
    beads: marks.filter((m) => m.type === "beads").map((m) => ({ kind: m.kind, size: Math.round((m.size / trim.h) * 1e4) / 1e4, line: flat(m.line) })),
  };

  const at = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * e.currentTarget.width, y: ((e.clientY - r.top) / r.height) * e.currentTarget.height };
  };
  const dab = (p: { x: number; y: number }) => {
    if (!photoIn) return;
    const { width: w, height: h } = photoIn;
    for (let y = Math.max(0, Math.floor(p.y - brush)); y <= Math.min(h - 1, p.y + brush); y++)
      for (let x = Math.max(0, Math.floor(p.x - brush)); x <= Math.min(w - 1, p.x + brush); x++)
        if ((x - p.x) ** 2 + (y - p.y) ** 2 <= brush * brush) shape.current[y * w + x] = tool === "erase" ? 0 : 255;
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = at(e);
    start0.current = { ...drag.current, moved: false };
    if (tool !== "crop") {
      past.current = [...past.current, { shape: shape.current.slice(), marks }].slice(-30);
      setSteps(past.current.length);
    }
    if (tracing) setDrawing([[drag.current.x, drag.current.y]]);
    if (tool === "restore") { dab(drag.current); paint(); }
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const from = drag.current;
    if (!from) return;
    const p = at(e);
    if (Math.hypot(p.x - start0.current.x, p.y - start0.current.y) > 5) start0.current.moved = true;
    if (tool === "crop") { setBox({ x: Math.min(from.x, p.x), y: Math.min(from.y, p.y), w: Math.abs(p.x - from.x), h: Math.abs(p.y - from.y) }); return; }
    if (tracing) { setDrawing((d) => [...d, [p.x, p.y]]); drag.current = p; return; }
    const steps = Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / (brush / 2)) || 1;
    for (let i = 1; i <= steps; i++) dab({ x: from.x + ((p.x - from.x) * i) / steps, y: from.y + ((p.y - from.y) * i) / steps });
    drag.current = p;
    paint();
  };
  const up = () => {
    if (!drag.current) return;
    drag.current = null;
    if (tool === "round" || tool === "mirror" || tool === "beads") {
      const line = tool === "beads" ? (start0.current.moved ? thin(drawing, 1.5) : drawing.slice(0, 1)) : tidyOutline(drawing);
      if (tool === "beads" || line.length > 2) setMarks((m) => [...m, { type: tool, kind, size: brush, line }]);
      setDrawing([]);
      return;
    }
    if (tool !== "crop") {
      if (tool === "erase" && !start0.current.moved && photoIn) eraseArea(photoIn, shape.current, start0.current.x, start0.current.y);
      redraw();
      return;
    }
    const big = whole.current;
    if (box && photoIn && big && box.w > 30 && box.h > 30) {
      // Where the box is on the large photo; a second box works inside the first
      const now = view.current;
      const k = now.w / photoIn.width;
      const x = Math.max(0, box.x), y = Math.max(0, box.y);
      const b = { x: now.x + x * k, y: now.y + y * k, w: Math.min(photoIn.width - x, box.x + box.w - x) * k, h: Math.min(photoIn.height - y, box.y + box.h - y) * k };
      const pad = Math.max(b.w, b.h) * 0.2;
      const x0 = Math.max(0, b.x - pad), y0 = Math.max(0, b.y - pad);
      const outer = { x: x0, y: y0, w: Math.min(big.width, b.x + b.w + pad) - x0, h: Math.min(big.height, b.y + b.h + pad) - y0 };
      const img = part(big, outer, 1100);
      const s = img.width / outer.w;
      const inner = { x: Math.round((b.x - x0) * s), y: Math.round((b.y - y0) * s), w: 0, h: 0 };
      inner.w = Math.min(img.width - inner.x, Math.round(b.w * s));
      inner.h = Math.min(img.height - inner.y, Math.round(b.h * s));
      area.current = { img, box: inner };
      view.current = b;
      const c = document.createElement("canvas");
      c.width = inner.w;
      c.height = inner.h;
      const ctx = c.getContext("2d")!;
      ctx.putImageData(img, -inner.x, -inner.y);
      setMarks([]);
      setPhotoIn(ctx.getImageData(0, 0, inner.w, inner.h));
    }
    setBox(null);
  };

  /** Shows the change now, and rebuilds the 3D once painting pauses. */
  function redraw() {
    paint();
    setDirty(true);
    clearTimeout(later.current);
    later.current = setTimeout(() => { finish(); setDirty(false); }, 700);
  }
  function undo() {
    const last = past.current.pop();
    if (!last) return;
    const painted = last.shape.some((v, i) => v !== shape.current[i]);
    shape.current = last.shape;
    setMarks(last.marks);
    setSteps(past.current.length);
    if (painted) redraw();
  }

  async function keep() {
    if (!result.current) return;
    setBusy("Saving the 3D…");
    setError("");
    try {
      onChange({ image: await uploadBlob(result.current), pair, depth, parts });
      setPhotoIn(null);
      setPreview("");
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy("");
  }

  const start = (
    <div className="m-row-btns">
      {photo && !photo.startsWith("/renders/") && <button type="button" className="m-btn" disabled={!!busy} onClick={() => open(async () => (await fetch(photo)).blob())}>{model ? "Make again from this photo" : "Make 3D from this photo"}</button>}
      <button type="button" className="m-btn" disabled={!!busy} onClick={() => input.current?.click()}>Choose another photo</button>
      <input ref={input} type="file" accept="image/*" hidden aria-label="Photo for the 3D" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) open(async () => f); }} />
      {model && <button type="button" className="text-btn danger" onClick={() => onChange(null)}>Remove 3D</button>}
      {busy && <span role="status">{busy}</span>}
    </div>
  );

  if (!photoIn) return (
    <div className="m-model">
      {model && (
        <div className="m-look">
          <Stage model={model} label="3D from your photo" />
          <div>
            <label className="field">Thickness<input type="range" min={0.2} max={1.4} step={0.05} value={model.depth} onChange={(e) => onChange({ ...model, depth: e.target.valueAsNumber })} /></label>
          </div>
        </div>
      )}
      {!model && <p className="hint">Any clear photo from the front works. Draw a box around one earring and the website cuts it out.</p>}
      {start}
      {error && <small className="error" role="alert">{error}</small>}
    </div>
  );

  return (
    <div className="m-model">
      <div className="m-maker">
        <div>
          <div className="m-tools" role="group" aria-label="Tool">{TOOLS.map(([t, name]) => <button key={t} type="button" className="m-btn" aria-pressed={tool === t} onClick={() => setTool(t)}>{name}</button>)}<button type="button" className="text-btn" disabled={!steps} onClick={undo}>Undo</button></div>
          <p className="hint">{HELP[tool]}</p>
          <div className="m-cut" style={{ aspectRatio: `${photoIn.width} / ${photoIn.height}`, maxWidth: `min(100%, ${(24 * photoIn.width) / photoIn.height}rem)` }}>
            <canvas ref={canvas} width={photoIn.width} height={photoIn.height} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
            <svg viewBox={`0 0 ${photoIn.width} ${photoIn.height}`} aria-hidden="true">
              {[...marks, ...(drawing.length ? [{ type: tool as Mark["type"], kind, size: brush, line: drawing }] : [])].map((m, i) => (
                <polyline key={i} data-type={m.type} points={(m.type === "beads" && m.line.length === 1 ? [m.line[0], [m.line[0][0] + 0.1, m.line[0][1]]] : m.line).map((q) => q.join(",")).join(" ")} strokeWidth={m.type === "beads" ? m.size * 2 : 3} />
              ))}
            </svg>
            {box && <i style={{ left: `${(box.x / photoIn.width) * 100}%`, top: `${(box.y / photoIn.height) * 100}%`, width: `${(box.w / photoIn.width) * 100}%`, height: `${(box.h / photoIn.height) * 100}%` }} />}
          </div>
        </div>
        <div>
          {busy && <p role="status">{busy}</p>}
          {preview ? <Stage model={{ image: preview, pair, depth, parts }} label="3D preview" /> : <div className="stage arch" />}
        </div>
      </div>
      {warn && <p className="m-warn" role="status">{warn}</p>}
      <div className="m-two">
        <label className="field">Background removal<input type="range" min={8} max={130} value={cut.strength} onChange={(e) => setCut({ ...cut, strength: e.target.valueAsNumber })} /></label>
        <label className="field">Thickness<input type="range" min={0.2} max={1.4} step={0.05} value={depth} onChange={(e) => setDepth(e.target.valueAsNumber)} /></label>
        {tool === "beads" && <label className="field">Kind<select value={kind} onChange={(e) => setKind(e.target.value as BeadKind)}>{Object.entries(BEADS).map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select></label>}
        {(tool === "erase" || tool === "restore" || tool === "beads") && <label className="field">{tool === "beads" ? "Bead size" : "Brush size"}<input type="range" min={4} max={80} value={brush} onChange={(e) => setBrush(e.target.valueAsNumber)} /></label>}
      </div>
      <label className="m-check"><input type="checkbox" checked={cut.gaps} onChange={(e) => setCut({ ...cut, gaps: e.target.checked })} /> Clear gaps inside the earring, like in a hoop</label>
      <label className="m-check"><input type="checkbox" checked={pair} onChange={(e) => setPair(e.target.checked)} /> The photo already shows both earrings</label>
      {error && <small className="error" role="alert">{error}</small>}
      <div className="m-row-btns">
        <button type="button" className="btn" disabled={!!busy || dirty || !preview} onClick={keep}>Use this 3D</button>
        <button type="button" className="text-btn" onClick={() => { area.current = null; const big = whole.current; if (big) view.current = { x: 0, y: 0, w: big.width, h: big.height }; setPhotoIn(first && new ImageData(first.data, first.width, first.height)); setTool("crop"); setMarks([]); setCut({ strength: 42, gaps: false }); }}>Start again</button>
        <button type="button" className="text-btn" onClick={() => { clearTimeout(later.current); setDirty(false); setPhotoIn(null); setPreview(""); }}>Cancel</button>
      </div>
    </div>
  );
}

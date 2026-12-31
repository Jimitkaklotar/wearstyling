"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { DESIGN_NAMES, METAL_NAMES, formatPrice, type Catalog, type Colour, type Look, type Product } from "@/lib/types";

export type Line = { key: string; qty: number; note: string; id?: string; option?: string; look?: Look };
export type FullLine = Line & { name: string; detail: string; image: string; price: number; available: boolean };

type Shop = {
  products: Product[];
  site: Catalog["site"];
  lines: FullLine[];
  count: number;
  total: number;
  add: (line: Omit<Line, "key">) => void;
  setQty: (key: string, qty: number) => void;
  saved: string[];
  toggleSaved: (id: string) => void;
  bagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  say: (message: string) => void;
  filter: string;
  setFilter: (category: string) => void;
  orderText: (name: string) => string;
};

const Context = createContext<Shop | null>(null);
export const useShop = () => useContext(Context)!;

export const RENDER_FOR: Record<Look["design"], string> = {
  jhumka: "rooperi-jhumka", bloom: "meadow", daisy: "daisy", leaf: "sunset", pearl: "pearl", halo: "lilac", confetti: "confetti",
};

/** If a photo cannot load, show the earring's 3D picture instead. */
export function pictureFallback(look: Look | null) {
  return (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const next = look && `/renders/${RENDER_FOR[look.design]}.webp`;
    if (next && !img.src.endsWith(next)) {
      img.src = next;
      img.style.objectFit = "contain";
    } else img.style.visibility = "hidden";
  };
}

const read = <T,>(key: string, empty: T): T => {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    return Array.isArray(value) ? (value as T) : empty;
  } catch {
    return empty;
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode: the bag lasts until the tab closes */
  }
};

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** "Haldi yellow", or for a colour from a photo: "a shade near Haldi yellow, #d9a420". */
function nameOf(hex: string, colours: Colour[]) {
  let best = { name: "", far: Infinity };
  for (const c of colours) {
    const [a, b] = [rgb(hex), rgb(c.hex)];
    const far = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    if (far < best.far) best = { name: c.name, far };
  }
  if (best.far === 0) return best.name;
  return best.far < 90 ? `a shade near ${best.name}, ${hex}` : hex;
}

export function ShopProvider({ catalog, children }: { catalog: Pick<Catalog, "products" | "site" | "studio">; children: ReactNode }) {
  const { products, site, studio } = catalog;
  const [bag, setBag] = useState<Line[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [filter, setFilter] = useState("All");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    setBag(read<Line[]>("wearstyling-bag", []).filter((l) => l && typeof l.key === "string" && l.qty > 0));
    setSaved(read<string[]>("wearstyling-saved", []));
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) write("wearstyling-bag", bag);
  }, [bag, ready]);
  useEffect(() => {
    if (ready) write("wearstyling-saved", saved);
  }, [saved, ready]);

  const say = useCallback((message: string) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 3200);
  }, []);

  const lines = useMemo<FullLine[]>(
    () =>
      bag.map((line) => {
        if (line.look) {
          const l = line.look;
          return {
            ...line,
            name: `Your ${DESIGN_NAMES[l.design]}`,
            detail: `main: ${nameOf(l.primary, studio.colours)}; second: ${nameOf(l.secondary, studio.colours)}; ${METAL_NAMES[l.metal].toLowerCase()}${l.mixed ? "; mismatched pair" : ""}`,
            image: `/renders/${RENDER_FOR[l.design]}.webp`,
            price: studio.price,
            available: true,
          };
        }
        const p = products.find((x) => x.id === line.id);
        const o = line.option ? p?.options.find((x) => x.name === line.option) : undefined;
        const available = !!p && !p.soldOut && (!line.option || !!o);
        return {
          ...line, available,
          name: p?.name ?? "This pair",
          detail: available ? (line.option ?? "") : "No longer available",
          image: o?.image || p?.image || "",
          price: o?.price ?? p?.price ?? 0,
        };
      }),
    [bag, products, studio],
  );
  const good = lines.filter((l) => l.available);
  const total = good.reduce((sum, l) => sum + l.price * l.qty, 0);

  const value: Shop = {
    products, site, lines, total, saved, bagOpen, setBagOpen, say, filter, setFilter,
    count: good.reduce((sum, l) => sum + l.qty, 0),
    add: (line) => {
      const key = JSON.stringify([line.id, line.option, line.look, line.note]);
      setBag((old) =>
        old.some((l) => l.key === key)
          ? old.map((l) => (l.key === key ? { ...l, qty: Math.min(99, l.qty + line.qty) } : l))
          : [...old, { ...line, key }],
      );
      setBagOpen(true);
    },
    setQty: (key, qty) => setBag((old) => (qty < 1 ? old.filter((l) => l.key !== key) : old.map((l) => (l.key === key ? { ...l, qty: Math.min(99, qty) } : l)))),
    toggleSaved: (id) => setSaved((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id])),
    orderText: (name) =>
      [
        "Hi Wearstyling! I'd like to order:",
        "",
        ...good.flatMap((l) => [
          `• ${l.name}${l.detail ? ` (${l.detail})` : ""} × ${l.qty}: ${formatPrice(l.price * l.qty)}`,
          ...(l.note ? [`  Note: ${l.note}`] : []),
        ]),
        "",
        `Estimated total: ${formatPrice(total)}`,
        `Name: ${name}`,
        ...(good.some((l) => l.look) ? ["", "I'll send my outfit photo here too."] : []),
      ].join("\n"),
  };

  return (
    <Context.Provider value={value}>
      {children}
      <div className="toast" role="status" data-on={!!toast}>{toast}</div>
    </Context.Provider>
  );
}

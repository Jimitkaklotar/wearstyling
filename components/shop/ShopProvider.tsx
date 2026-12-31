"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { formatPrice, type Catalog, type Look, type Product } from "@/lib/types";

export type Line = { key: string; qty: number; note: string; id: string; option?: string };
export type FullLine = Line & { name: string; detail: string; image: string; price: number; available: boolean };

type Shop = {
  products: Product[];
  site: Catalog["site"];
  texts: Catalog["texts"];
  hidden: Catalog["hidden"];
  lines: FullLine[];
  count: number;
  total: string;
  add: (line: Omit<Line, "key">) => void;
  setQty: (key: string, qty: number) => void;
  saved: string[];
  toggleSaved: (id: string) => void;
  bagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  say: (message: string) => void;
  filter: string;
  setFilter: (category: string) => void;
  query: string;
  setQuery: (text: string) => void;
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

export function ShopProvider({ catalog, children }: { catalog: Pick<Catalog, "products" | "site" | "texts" | "hidden">; children: ReactNode }) {
  const { products, site, texts, hidden } = catalog;
  const [bag, setBag] = useState<Line[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    setBag(read<Line[]>("wearstyling-bag", []).filter((l) => l && typeof l.key === "string" && typeof l.id === "string" && l.qty > 0));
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
    [bag, products],
  );
  const good = lines.filter((l) => l.available);
  const sum = good.reduce((n, l) => n + l.price * l.qty, 0);
  const open = good.some((l) => !l.price);
  const total = !open ? formatPrice(sum) : sum ? `${formatPrice(sum)} + pairs to be priced` : "We'll tell you in the chat";

  const value: Shop = {
    products, site, texts, hidden, lines, total, saved, bagOpen, setBagOpen, say, filter, setFilter, query, setQuery,
    count: good.reduce((sum, l) => sum + l.qty, 0),
    add: (line) => {
      const key = JSON.stringify([line.id, line.option, line.note]);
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
        open && !sum ? "Please tell me the price." : `Estimated total: ${total}`,
        `Name: ${name}`,
      ].join("\n"),
  };

  return (
    <Context.Provider value={value}>
      {children}
      <div className="toast" role="status" data-on={!!toast}>{toast}</div>
    </Context.Provider>
  );
}

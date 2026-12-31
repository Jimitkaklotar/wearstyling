"use client";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "./hooks";

/** A row that scrolls sideways when it does not fit: finger, mouse drag, trackpad, keyboard or the arrows. */
export function SwipeRow({ className, label, children }: { className: string; label: string; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const drag = useRef({ id: -1, x: 0, left: 0, moved: false });
  const [place, setPlace] = useState({ fits: true, at: 0, size: 1 });
  const still = useReducedMotion();

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const read = () => {
      const room = el.scrollWidth - el.clientWidth;
      setPlace({ fits: room < 2, at: room < 2 ? 0 : Math.min(1, Math.max(0, el.scrollLeft / room)), size: el.clientWidth / el.scrollWidth });
    };
    read();
    el.addEventListener("scroll", read, { passive: true });
    const sizes = new ResizeObserver(read);
    sizes.observe(el);
    for (const child of el.children) sizes.observe(child);
    return () => { el.removeEventListener("scroll", read); sizes.disconnect(); };
  }, [children]);

  const step = () => {
    const [a, b] = row.current?.children ?? [];
    return a && b ? b.getBoundingClientRect().left - a.getBoundingClientRect().left : 0;
  };
  const go = (way: number) => row.current?.scrollBy({ left: way * step(), behavior: still ? "instant" : "smooth" });

  // Touch scrolls by itself; a mouse needs help
  const down = (e: PointerEvent) => {
    drag.current.moved = false;
    if (e.pointerType !== "mouse" || e.button !== 0 || place.fits || !row.current) return;
    drag.current = { id: e.pointerId, x: e.clientX, left: row.current.scrollLeft, moved: false };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    const el = row.current;
    if (d.id !== e.pointerId || !el) return;
    const dx = e.clientX - d.x;
    if (!d.moved) {
      if (Math.abs(dx) < 6) return;
      d.moved = true;
      el.setPointerCapture(e.pointerId);
      el.dataset.drag = "true";
    }
    el.scrollLeft = d.left - dx;
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    const el = row.current;
    if (d.id !== e.pointerId || !el) return;
    d.id = -1;
    if (!d.moved) return;
    delete el.dataset.drag;
    const size = step();
    const cards = el.scrollLeft / size;
    const next = el.scrollLeft > d.left ? Math.ceil(cards - 0.15) : Math.floor(cards + 0.15);
    el.scrollTo({ left: next * size, behavior: still ? "instant" : "smooth" });
  };
  // Letting go after a drag must not open the card
  const click = (e: MouseEvent) => {
    if (!drag.current.moved) return;
    drag.current.moved = false;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <>
      <div ref={row} className={className} data-fits={place.fits} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onClickCapture={click} onDragStart={(e) => { if (!place.fits) e.preventDefault(); }}>{children}</div>
      {!place.fits && (
        <div className="swipe-tools" role="group" aria-label={label}>
          <button type="button" className="icon-btn" aria-label="Previous" disabled={place.at < 0.01} onClick={() => go(-1)}><Arrow back /></button>
          <span className="swipe-bar" aria-hidden="true" style={{ "--size": place.size, "--at": place.at } as CSSProperties}><i /></span>
          <button type="button" className="icon-btn" aria-label="Next" disabled={place.at > 0.99} onClick={() => go(1)}><Arrow /></button>
        </div>
      )}
    </>
  );
}

function Arrow({ back = false }: { back?: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={back ? "M19 12H5m6-6-6 6 6 6" : "M5 12h14m-6-6 6 6-6 6"} /></svg>;
}

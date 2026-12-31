"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Catalog } from "@/lib/types";
import { useReducedMotion } from "./hooks";

type Item = { name: string; text: string } | { image: string };

/** Review cards that move along by themselves, forever. They wait while someone is reading, or when paused.
 *  With animations off the next card simply appears, without sliding. */
export function Reviews({ messages, screenshots, sample }: { messages: Catalog["messages"]; screenshots: string[]; sample: boolean }) {
  const items: Item[] = [...messages, ...screenshots.map((image) => ({ image }))];
  const total = items.length;
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [jump, setJump] = useState(false); // true for the invisible step from the copies back to the start
  const [reading, setReading] = useState(false);
  const [paused, setPaused] = useState(false);
  const [fits, setFits] = useState(false);
  const still = useReducedMotion();
  const loops = total > 1 && !fits;

  // Nothing to move when every card is already visible
  useEffect(() => {
    const check = () => setFits(total <= Number(getComputedStyle(track.current!).getPropertyValue("--show") || 1));
    check();
    addEventListener("resize", check);
    return () => removeEventListener("resize", check);
  }, [total]);

  useEffect(() => {
    if (!loops || paused || reading) return;
    const timer = setInterval(() => { if (!document.hidden) setAt((n) => Math.min(n + 1, total)); }, 4500);
    return () => clearInterval(timer);
  }, [loops, paused, reading, total]);

  // Past the last review the copies are showing: once the slide ends, return to the real first card unseen
  useEffect(() => {
    if (at < total) return;
    const timer = setTimeout(() => { setJump(true); setAt(0); }, still ? 0 : 750);
    return () => clearTimeout(timer);
  }, [at, total, still]);
  useEffect(() => {
    if (!jump) return;
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setJump(false)));
    return () => cancelAnimationFrame(frame);
  }, [jump]);

  const now = at % total;
  return (
    <div className="loop" role="region" aria-roledescription="carousel" aria-label="Customer reviews"
      onMouseEnter={() => setReading(true)} onMouseLeave={() => setReading(false)}
      onFocus={() => setReading(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setReading(false); }}>
      <div className="loop-window">
        <div ref={track} className="loop-track" data-jump={jump} data-fits={!loops} style={{ "--at": loops ? at : 0 } as CSSProperties}>
          {(loops ? [...items, ...items] : items).map((r, i) => (
            <figure key={i} className="review" aria-hidden={i >= total || undefined}>
              {"image" in r ? <img src={r.image} alt={`Customer review ${(i % total) + 1}`} /> : (
                <>
                  <i aria-hidden="true">♡</i>
                  <blockquote>{r.text}</blockquote>
                  <figcaption>{r.name}</figcaption>
                  {sample && <em>Sample</em>}
                </>
              )}
            </figure>
          ))}
        </div>
      </div>
      {loops && (
        <div className="loop-tools">
          {items.map((_, i) => <button key={i} type="button" className="dot" aria-label={`Review ${i + 1}`} aria-current={i === now || undefined} onClick={() => setAt(i)} />)}
          <button type="button" className="text-btn" onClick={() => setPaused(!paused)}>{paused ? "Play" : "Pause"}</button>
        </div>
      )}
    </div>
  );
}

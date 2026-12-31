"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { smoothWheel } from "@/lib/smoothScroll";
import { useReducedMotion } from "./hooks";

/**
 * All scroll movement below the opening story.
 *  .reveal        fades up once, the first time it is seen
 *  .card          drops in and swings, like an earring being hung up
 *  [data-scroll]  gets --p, from 0 (entering at the bottom) to 1 (leaving at the top), and CSS moves it
 * Without JavaScript, or with reduced motion switched on, everything is simply visible and still.
 */
export function Motion() {
  const path = usePathname();
  const still = useReducedMotion();
  useEffect(() => {
    if (still || document.documentElement.dataset.motion === "off") return;
    const stopWheel = smoothWheel();

    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.remove("wait");
        seen.unobserve(e.target);
      }),
      { rootMargin: "0px 0px -10% 0px" },
    );
    // Pages can arrive after the address changes, so new blocks are picked up whenever they appear.
    const known = new WeakSet<Element>();
    let moving: HTMLElement[] = [];
    const collect = () => {
      moving = [...document.querySelectorAll<HTMLElement>("[data-scroll]")];
      document.querySelectorAll(".reveal, .card").forEach((el) => {
        if (known.has(el)) return;
        known.add(el);
        if (el.getBoundingClientRect().top < innerHeight) return;
        el.classList.add("wait");
        seen.observe(el);
      });
    };

    let frame = 0;
    const update = () => {
      frame = 0;
      // Read every position first, then write, so the browser lays out the page only once.
      const at = moving.map((el) => el.getBoundingClientRect());
      moving.forEach((el, i) => {
        const p = (innerHeight - at[i].top) / (innerHeight + at[i].height);
        if (p > -0.2 && p < 1.2) el.style.setProperty("--p", Math.min(1, Math.max(0, p)).toFixed(4));
      });
    };
    const ask = () => { frame ||= requestAnimationFrame(update); };
    collect();
    update();
    let pending = 0;
    const added = new MutationObserver(() => {
      pending ||= requestAnimationFrame(() => { pending = 0; collect(); update(); });
    });
    added.observe(document.body, { childList: true, subtree: true });
    document.documentElement.classList.add("moves");
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => {
      stopWheel();
      seen.disconnect();
      added.disconnect();
      cancelAnimationFrame(pending);
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
      document.documentElement.classList.remove("moves");
      document.querySelectorAll(".wait").forEach((el) => el.classList.remove("wait"));
    };
  }, [path, still]);
  return null;
}

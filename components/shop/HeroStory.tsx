"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Look } from "@/lib/types";
import { useCan3D, useInView, useReducedMotion } from "./hooks";

const HeroCanvas = dynamic(() => import("@/components/three/HeroCanvas"), { ssr: false });

const PIECES = [
  { at: 0.25, title: "It opens with a flower", text: "Eight little petals around a bead, sitting right at the ear." },
  { at: 0.35, title: "A mirror, to catch the light", text: "Framed in colour and dotted with beads on all four sides." },
  { at: 0.45, title: "And a bell, for the swing", text: "It moves when you laugh. That is the whole point of a jhumka." },
];
const OUTFITS = [
  { at: 0.66, title: "For the red lehenga", cloth: "#c8202f", primary: "#c8202f", secondary: "#fbf0dc" },
  { at: 0.78, title: "For the haldi yellow", cloth: "#f0ac1f", primary: "#f0ac1f", secondary: "#e0337a" },
  { at: 0.89, title: "For the peacock saree", cloth: "#0f7f86", primary: "#0f7f86", secondary: "#f6c453" },
];
const FIRST = { primary: "#ec3f82", secondary: "#f6b3cb" };

export function HeroStory({ title, text }: { title: string; text: string }) {
  const section = useRef<HTMLElement>(null);
  const arch = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [step, setStep] = useState(-1); // -1 headline, 0-2 pieces, 3-5 outfits
  const inView = useInView(section);
  const can = useCan3D();
  const still = useReducedMotion();

  useEffect(() => {
    if (still) {
      progress.current = 0;
      setStep(-1);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = section.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - innerHeight)));
      progress.current = p;
      const grow = Math.min(1, Math.max(0, (p - 0.13) / 0.12)).toFixed(3);
      if (arch.current && arch.current.style.getPropertyValue("--grow") !== grow) arch.current.style.setProperty("--grow", grow);
      const marks = [...PIECES, ...OUTFITS];
      let now = p > 0.14 ? -2 : -1;
      marks.forEach((m, i) => { if (p >= m.at) now = i; });
      if (now === 2 && p > 0.57) now = -2; // a pause while the jhumka closes up
      setStep(now);
    };
    const onScroll = () => { frame ||= requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, [still]);

  const outfit = step >= 3 ? OUTFITS[step - 3] : null;
  const look: Look = { design: "jhumka", metal: "gold", primary: outfit?.primary ?? FIRST.primary, secondary: outfit?.secondary ?? FIRST.secondary };

  return (
    <section ref={section} className="story-scroll" data-still={still}>
      <div className="pin">
        <div ref={arch} className="hero-arch" style={outfit ? ({ "--cloth": outfit.cloth } as CSSProperties) : undefined} data-dressed={!!outfit} aria-hidden="true" />
        <div className="hero-3d" aria-hidden="true">
          {can === false && <img src="/renders/rooperi-jhumka.webp" alt="" />}
          {can && <HeroCanvas progress={progress} look={look} active={inView} />}
        </div>

        <div className="hero-copy container" data-on={step === -1}>
          <h1>{title}</h1>
          <div>
            {text && <p>{text}</p>}
            <div className="row">
              <a className="btn dark" href="#studio">Design your pair</a>
              <a className="btn ghost" href="#shop">Shop earrings</a>
            </div>
          </div>
        </div>

        <div className="scenes container">
        {PIECES.map((c, i) => (
          <div key={c.title} className={`piece piece-${i}`} data-on={step === i}>
            <h2>{c.title}</h2>
            <p>{c.text}</p>
          </div>
        ))}
        {OUTFITS.map((c, i) => (
          <div key={c.title} className="outfit" data-on={step === i + 3}>
            <h2>{c.title}</h2>
          </div>
        ))}
        <p className="outfit-note" data-on={step >= 3}>Same jhumka, your colours.</p>
        </div>
      </div>
    </section>
  );
}

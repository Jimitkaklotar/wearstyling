"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Look, Model } from "@/lib/types";
import type { Spin } from "@/components/three/StageCanvas";
import { useCan3D, useInView, useReducedMotion } from "./hooks";
import { RENDER_FOR } from "./ShopProvider";

const StageCanvas = dynamic(() => import("@/components/three/StageCanvas"), { ssr: false });

/** A 3D pair the visitor can turn by dragging or with the arrow keys. */
export function Stage({ look, model, label, hint = true }: { look?: Look | null; model?: Model | null; label: string; hint?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, "300px");
  const loaded = useRef(false);
  if (near) loaded.current = true;
  const [broken, setBroken] = useState("");
  const can = useCan3D();
  const still = useReducedMotion();
  const spin = useRef<Spin>({ x: 0.05, y: -0.35, held: false, free: -1e9 });
  const last = useRef({ x: 0, y: 0 });

  // Scrolling turns the pair as well
  useEffect(() => {
    if (!near || still) return;
    let y = scrollY;
    const turn = () => {
      const step = Math.max(-200, Math.min(200, scrollY - y));
      y = scrollY;
      if (!spin.current.held) spin.current.y += step * 0.0022;
    };
    addEventListener("scroll", turn, { passive: true });
    return () => removeEventListener("scroll", turn);
  }, [near, still]);

  const down = (e: PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    spin.current.held = true;
    last.current = { x: e.clientX, y: e.clientY };
  };
  const move = (e: PointerEvent) => {
    const s = spin.current;
    if (!s.held) return;
    s.y += (e.clientX - last.current.x) * 0.011;
    if (e.pointerType === "mouse") s.x = Math.max(-0.6, Math.min(0.7, s.x + (e.clientY - last.current.y) * 0.006));
    last.current = { x: e.clientX, y: e.clientY };
  };
  const up = () => {
    if (!spin.current.held) return;
    spin.current.held = false;
    spin.current.free = performance.now();
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    spin.current.free = performance.now();
    spin.current.y += e.key === "ArrowLeft" ? -0.4 : 0.4;
  };

  const failed = !!model && broken === model.image;
  const flat = can === false || failed;
  const picture = model?.image ?? (look && `/renders/${RENDER_FOR[look.design]}.webp`);

  return (
    <div ref={box} className="stage arch" tabIndex={0} role="img" aria-label={`${label}. Drag, or use the left and right arrow keys, to turn it.`}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys}>
      {flat && picture && <img src={picture} alt="" />}
      {can && !failed && loaded.current && <StageCanvas look={look} model={model} spin={spin} active={near} still={still} onFail={() => setBroken(model?.image ?? "")} />}
      {can && hint && <span className="stage-hint" aria-hidden="true">Drag to turn</span>}
    </div>
  );
}

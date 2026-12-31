"use client";
import { useEffect, useState, type RefObject } from "react";
import { motionOn, onMotionChange } from "@/lib/motion";

export function useInView(ref: RefObject<Element | null>, margin = "0px") {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: margin });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref, margin]);
  return on;
}

/** null until checked, then whether this device can draw 3D. */
export function useCan3D() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      setOk(!!gl);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      setOk(false);
    }
  }, []);
  return ok;
}

export function useReducedMotion() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const update = () => setOn(!motionOn());
    update();
    return onMotionChange(update);
  }, []);
  return on;
}

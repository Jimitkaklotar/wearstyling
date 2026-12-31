"use client";
import { useEffect, useState } from "react";
import { motionOn, onMotionChange, setMotion } from "@/lib/motion";

/** Only for visitors whose device asks for less motion: lets them choose the animated version, and go back. */
export function MotionSwitch({ place }: { place: "float" | "footer" }) {
  const [state, setState] = useState<"none" | "on" | "off">("none");
  useEffect(() => {
    const read = () => setState(matchMedia("(prefers-reduced-motion: reduce)").matches || !motionOn() ? (motionOn() ? "on" : "off") : "none");
    read();
    return onMotionChange(read);
  }, []);
  if (place === "float") {
    return state === "off" ? <button type="button" className="motion-on" onClick={() => setMotion(true)}><i aria-hidden="true" />Turn on animations</button> : null;
  }
  return state === "on" ? <button type="button" className="text-btn" onClick={() => setMotion(false)}>Turn off animations</button> : null;
}

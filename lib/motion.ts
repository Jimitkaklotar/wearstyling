/*
 * Whether the site may animate. A visitor whose device asks for less motion gets a still page,
 * unless they press "Turn on animations". The choice is kept on their device.
 * The script in app/layout.tsx sets data-motion before the first paint.
 */
export const MOTION_KEY = "wearstyling-motion";
const EVENT = "wearstyling-motion";

export const motionScript = `try{var m=localStorage.getItem("${MOTION_KEY}"),r=matchMedia("(prefers-reduced-motion: reduce)").matches;document.documentElement.dataset.motion=m==="on"||(!r&&m!=="off")?"on":"off"}catch(e){}`;

export const motionOn = () => document.documentElement.dataset.motion !== "off";

export function setMotion(on: boolean) {
  document.documentElement.dataset.motion = on ? "on" : "off";
  try {
    localStorage.setItem(MOTION_KEY, on ? "on" : "off");
  } catch {
    /* lasts until the page closes */
  }
  dispatchEvent(new Event(EVENT));
}

export function onMotionChange(run: () => void) {
  addEventListener(EVENT, run);
  return () => removeEventListener(EVENT, run);
}

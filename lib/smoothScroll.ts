/** Can this element, or one around it, scroll by itself in this direction? Then leave the wheel alone. */
function scrollsInside(target: EventTarget | null, dy: number) {
  for (let el = target instanceof Element ? target : null; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el instanceof HTMLDialogElement) return true;
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) {
      if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
    }
  }
  return false;
}

/** Turns the wheel's hard steps into one gliding movement. Touch, keyboard and the scrollbar stay native. */
export function smoothWheel() {
  let goal = scrollY;
  let at = scrollY;
  let frame = 0;
  let last = 0;

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const glide = (now: number) => {
    // Something else moved the page, such as a menu link: let it win
    if (Math.abs(scrollY - at) > 3) return stop();
    const dt = Math.min(0.045, Math.max(0.004, (now - last) / 1000));
    last = now;
    at += (goal - at) * (1 - Math.exp(-dt * 7.5));
    if (Math.abs(goal - at) < 0.4) at = goal;
    scrollTo({ top: at, behavior: "instant" });
    frame = at === goal ? 0 : requestAnimationFrame(glide);
  };
  const wheel = (e: WheelEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (document.querySelector("dialog[open]") || scrollsInside(e.target, e.deltaY)) return stop();
    e.preventDefault();
    const step = e.deltaMode === 1 ? e.deltaY * 34 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (!frame) goal = at = scrollY;
    goal = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, goal + step));
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(glide);
    }
  };
  addEventListener("wheel", wheel, { passive: false });
  addEventListener("keydown", stop);
  addEventListener("pointerdown", stop);
  return () => {
    stop();
    removeEventListener("wheel", wheel);
    removeEventListener("keydown", stop);
    removeEventListener("pointerdown", stop);
  };
}

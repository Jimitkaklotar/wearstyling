import type { Look } from "@/lib/types";
import { Stage } from "./Stage";

// The only two 3D models on the home page
const LEFT: Look = { design: "bloom", primary: "#b48bd6", secondary: "#a9c79a", metal: "gold", mixed: true };
const RIGHT: Look = { design: "leaf", primary: "#d9618c", secondary: "#8a63bd", metal: "gold", mixed: true };
const Star = ({ n }: { n: number }) => <svg className={`star star-${n}`} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0c1 7.500 4.500 11 12 12-7.500 1-11 4.500-12 12-1-7.500-4.500-11-12-12 7.500-1 11-4.500 12-12Z" /></svg>;

export function Hero({ title, text }: { title: string; text: string }) {
  return (
    <section className="hero">
      <div className="hero-in">
        <div className="frame frame-left"><Stage look={LEFT} label="Lilac and sage flower earrings in 3D" hint={false} /></div>
        <div className="hero-copy">
          <Star n={1} /><Star n={2} /><Star n={3} /><Star n={4} />
          <h1>{title}</h1>
          {text && <p>{text}</p>}
          <a className="btn big" href="#shop">Shop Now</a>
        </div>
        <div className="frame frame-right"><Stage look={RIGHT} label="Pink and violet leaf earrings in 3D" hint={false} /></div>
      </div>
    </section>
  );
}

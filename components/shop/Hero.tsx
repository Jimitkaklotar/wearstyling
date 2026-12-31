import { DESIGN_NAMES, type Look } from "@/lib/types";
import { Stage } from "./Stage";

const Star = ({ n }: { n: number }) => <svg className={`star star-${n}`} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0c1 7.500 4.500 11 12 12-7.500 1-11 4.500-12 12-1-7.500-4.500-11-12-12 7.500-1 11-4.500 12-12Z" /></svg>;

/** Holds the only two 3D models on the home page. */
export function Hero({ title, text, button, left, right }: { title: string; text: string; button: string; left: Look; right: Look }) {
  return (
    <section className="hero">
      <div className="hero-in">
        <div className="frame frame-left"><Stage look={left} label={`${DESIGN_NAMES[left.design]} earrings in 3D`} hint={false} /></div>
        <div className="hero-copy">
          <Star n={1} /><Star n={2} /><Star n={3} /><Star n={4} />
          <h1>{title}</h1>
          {text && <p>{text}</p>}
          <a className="btn big" href="#shop">{button}</a>
        </div>
        <div className="frame frame-right"><Stage look={right} label={`${DESIGN_NAMES[right.design]} earrings in 3D`} hint={false} /></div>
      </div>
    </section>
  );
}

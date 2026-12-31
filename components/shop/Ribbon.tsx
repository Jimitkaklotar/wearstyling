const WORDS = [["Pick it", "meadow"], ["Match it", "sunset"], ["Wear it", "daisy"]] as const;

/** Large words and earrings that slide sideways as the page scrolls. Decoration only. */
export function Ribbon() {
  return (
    <div className="ribbon" data-scroll aria-hidden="true">
      <div>
        {[0, 1, 2, 3].flatMap((n) => WORDS.map(([word, img]) => <span key={word + n}>{word}<img src={`/renders/${img}.webp`} alt="" /></span>))}
      </div>
    </div>
  );
}

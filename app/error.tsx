"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="section page"><div className="container">
      <h1>The shop didn&apos;t load</h1>
      <p className="none">Please try again in a moment.</p>
      <button type="button" className="btn" onClick={reset}>Try again</button>
</div></section>
  );
}

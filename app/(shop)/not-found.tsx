import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section page"><div className="container">
      <h1>This pair has wandered off</h1>
      <p className="none">It may have sold out or moved. <Link href="/#shop">See all earrings</Link></p>
</div></section>
  );
}

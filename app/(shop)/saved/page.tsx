import type { Metadata } from "next";
import { Saved } from "@/components/shop/Saved";

export const metadata: Metadata = { title: "Saved earrings", robots: { index: false } };
export default function SavedPage() {
  return <Saved />;
}

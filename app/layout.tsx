import type { Metadata, Viewport } from "next";
import { DM_Sans, Playfair_Display } from "next/font/google";
import type { ReactNode } from "react";
import { motionScript } from "@/lib/motion";
import "./globals.css";

const sans = DM_Sans({ subsets: ["latin", "latin-ext"], variable: "--sans" });
const serif = Playfair_Display({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], variable: "--serif" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "Wearstyling | Handmade earrings, made to match", template: "%s | Wearstyling" },
  description: "Handmade, lightweight earrings you can colour to match your outfit. Design a pair in 3D and order on WhatsApp or Instagram.",
  openGraph: { siteName: "Wearstyling", type: "website", images: [{ url: "/share.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#da8ee7" };

const theme = `try{if(localStorage.getItem("wearstyling-theme")==="dark")document.documentElement.dataset.theme="dark"}catch(e){};`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: theme + motionScript }} /></head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}

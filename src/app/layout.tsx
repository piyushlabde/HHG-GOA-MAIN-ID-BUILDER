import type { Metadata, Viewport } from "next";
import { poppins } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "HH Goa 2026 — Builder ID",
  description: "Upload a photo, get your Hacker House Goa 2026 Builder ID card.",
  openGraph: {
    title: "HH Goa 2026 — Builder ID",
    description: "Upload a photo, get your Hacker House Goa 2026 Builder ID card.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#052d1d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={poppins.variable}>
      <body>{children}</body>
    </html>
  );
}

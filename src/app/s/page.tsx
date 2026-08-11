import type { Metadata } from "next";
import { BRAND } from "@/lib/brand";

type Search = { searchParams: Promise<{ img?: string }> };

/** Only serve previews for images we actually stored. */
function safe(img?: string): string | null {
  if (!img) return null;
  try {
    const u = new URL(img);
    return u.protocol === "https:" && u.hostname.endsWith("blob.vercel-storage.com") ? u.toString() : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ searchParams }: Search): Promise<Metadata> {
  const img = safe((await searchParams).img);
  const title = "HH Goa 2026 — Builder ID";
  const description = `Built at Hacker House Goa 2026. ${BRAND.hashtag}`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: img ? [{ url: img, width: 1080, height: 1500 }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: img ? [img] : [],
    },
  };
}

export default async function SharePage({ searchParams }: Search) {
  const img = safe((await searchParams).img);
  return (
    <main className="wrap" style={{ maxWidth: 520, textAlign: "center" }}>
      <header className="masthead">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/hh-goa-wordmark.png" alt="Hacker House Goa" />
      </header>
      {img ? (
        <>
          <div className="stage">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img} alt="Builder ID card" style={{ width: "100%", borderRadius: 6, display: "block" }} />
          </div>
          <div className="actions" style={{ marginTop: 20, gridTemplateColumns: "1fr" }}>
            <a className="act primary" href={img} download style={{ textDecoration: "none", display: "block" }}>
              Download this card
            </a>
          </div>
        </>
      ) : (
        <p className="note">That share link has expired or is missing its image.</p>
      )}
      <p className="note" style={{ marginTop: 22 }}>
        <a href="/" style={{ color: "var(--gold)" }}>Make your own</a>
      </p>
    </main>
  );
}

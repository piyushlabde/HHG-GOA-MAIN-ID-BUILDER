"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BRAND } from "@/lib/brand";
import { poppins } from "@/lib/fonts";
import { CARD_H, CARD_W, drawBackground, drawCard, PHOTO_SLOT } from "@/lib/card";
import { Adjust, DEFAULT_ADJUST, canvasToBlob, fitSquare, readPhoto } from "@/lib/image";

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error(src));
    i.src = src;
  });
}

export default function Page() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const assets = useRef<{ wordmark: HTMLImageElement; studio: HTMLImageElement; bg: HTMLCanvasElement } | null>(null);
  const photo = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [adjust, setAdjust] = useState<Adjust>(DEFAULT_ADJUST);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const family = poppins.style.fontFamily;

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const a = assets.current;
    if (!canvas || !a) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const slot = photo.current ? fitSquare(photo.current, PHOTO_SLOT.size, adjust) : null;
    drawCard(ctx, { name, role, photo: slot }, { ...a, font: family });
  }, [name, role, adjust, family]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [wordmark, studio] = await Promise.all([
          loadImg("/assets/hh-goa-wordmark.png"),
          loadImg("/assets/247pm-studio.png"),
        ]);
        // Text must not fall back to a system font on first paint.
        await Promise.all([
          document.fonts.load(`500 62px ${family}`),
          document.fonts.load(`300 17px ${family}`),
        ]).catch(() => undefined);

        const bg = document.createElement("canvas");
        bg.width = CARD_W;
        bg.height = CARD_H;
        drawBackground(bg.getContext("2d")!);

        if (cancelled) return;
        assets.current = { wordmark, studio, bg };
        const el = document.getElementById("bg") as HTMLImageElement | null;
        if (el) el.src = bg.toDataURL("image/jpeg", 0.7);
        setReady(true);
      } catch {
        setError("Couldn't load the brand assets. Refresh and try again.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [family]);

  useEffect(() => {
    if (ready) render();
  }, [ready, render]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setBusy("Reading your photo");
    try {
      photo.current = await readPhoto(file);
      setHasPhoto(true);
      setAdjust(DEFAULT_ADJUST);
      render();
    } catch {
      setError("Couldn't read that photo. Try a screenshot of it, or a different file.");
    } finally {
      setBusy(null);
    }
  }

  async function currentBlob() {
    const canvas = canvasRef.current!;
    return canvasToBlob(canvas);
  }

  async function download() {
    setBusy("Building your card");
    try {
      const blob = await currentBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hh-goa-2026-builder-id-${(name || "builder").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      setError("Couldn't save the image. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function share() {
    setBusy("Preparing your post");
    try {
      const blob = await currentBlob();
      const file = new File([blob], "hh-goa-2026-builder-id.png", { type: "image/png" });

      // Best path: hand the real PNG to the native share sheet.
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: BRAND.caption });
        return;
      }

      // Otherwise host the image and let X unfurl it as the link preview.
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/share", { method: "POST", body });
      if (res.ok) {
        const { url } = (await res.json()) as { url: string };
        window.open(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(BRAND.caption)}&url=${encodeURIComponent(url)}`,
          "_blank",
          "noopener",
        );
        return;
      }

      await download();
      window.open(
        `https://twitter.com/intent/tweet?text=${encodeURIComponent(BRAND.caption)}`,
        "_blank",
        "noopener",
      );
      setError("Sharing directly isn't available here, so the card downloaded instead. Attach it to the tweet.");
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") setError("Couldn't open the share sheet. Download the card and post it manually.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img id="bg" alt="" aria-hidden="true" />

      <main className="wrap">
        <header className="masthead">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/hh-goa-wordmark.png" alt="Hacker House Goa" />
          <p>Builder ID · Oct 2026</p>
        </header>

        <div className="grid">
          <section className="stage">
            <canvas ref={canvasRef} width={CARD_W} height={CARD_H} aria-label="Your builder ID card" />
          </section>

          <section className="panel">
            <button type="button" className="drop" onClick={() => fileRef.current?.click()}>
              <span className="badge" aria-hidden="true">+</span>
              <span>
                <b>{hasPhoto ? "Use a different photo" : "Upload your photo"}</b>
                <span>JPG, PNG or HEIC. Any shape — it crops itself.</span>
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,.heic,.heif"
              onChange={onFile}
              hidden
            />

            <div className="field">
              <label htmlFor="name">Name</label>
              <input
                id="name"
                type="text"
                value={name}
                maxLength={28}
                placeholder="Ananya Sharma"
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="role">Stack or role</label>
              <input
                id="role"
                type="text"
                value={role}
                maxLength={32}
                placeholder="Full-stack / AI"
                onChange={(e) => setRole(e.target.value)}
              />
            </div>

            {hasPhoto && (
              <div className="adjust">
                <div className="row">
                  <span>Zoom</span>
                  <input
                    type="range" min="1" max="2.4" step="0.02" value={adjust.zoom}
                    onChange={(e) => setAdjust({ ...adjust, zoom: Number(e.target.value) })}
                  />
                </div>
                <div className="row">
                  <span>Across</span>
                  <input
                    type="range" min="-0.35" max="0.35" step="0.01" value={adjust.dx}
                    onChange={(e) => setAdjust({ ...adjust, dx: Number(e.target.value) })}
                  />
                </div>
                <div className="row">
                  <span>Up/down</span>
                  <input
                    type="range" min="-0.35" max="0.35" step="0.01" value={adjust.dy}
                    onChange={(e) => setAdjust({ ...adjust, dy: Number(e.target.value) })}
                  />
                </div>
              </div>
            )}

            <div className="actions">
              <button className="act primary" onClick={download} disabled={!ready || !!busy}>
                Download
              </button>
              <button className="act ghost" onClick={share} disabled={!ready || !!busy}>
                Share to X
              </button>
            </div>

            <p className={`note${error ? " err" : ""}`}>
              {error ?? busy ?? "Your title is generated from your stack. No account, nothing stored unless you share."}
            </p>
          </section>
        </div>
      </main>

      <footer className="foot">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/247pm-studio.png" alt="2:47 PM Studio" />
        <span>{BRAND.hashtag}</span>
      </footer>
    </>
  );
}

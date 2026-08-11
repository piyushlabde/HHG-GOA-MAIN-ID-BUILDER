# HH Goa 2026 — Builder ID

Upload a photo, get a branded Hacker House Goa 2026 Builder ID card. No login,
no signup, one pass from upload to download.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Deploy

Deploys to Vercel as-is. For the desktop share fallback, add a Blob store
(Storage → Create → Blob) which sets `BLOB_READ_WRITE_TOKEN` automatically.
Without it the app still works — Share falls back to downloading the card and
opening a pre-filled tweet.

## How it works

- `src/lib/card.ts` — draws the whole card to a 1080×1500 canvas. The palm
  background is compound-frond geometry (rachis + swept leaflets), rendered once
  and cached so typing doesn't redraw it.
- `src/lib/image.ts` — HEIC decode via `heic2any` (canvas can't read HEIC, so
  iPhone uploads break without it), downscale to 2000px, centre-weighted cover
  fit with optional zoom/pan.
- `src/lib/brand.ts` — palette, and the builder-title keyword buckets. Titles are
  hashed from name+role so the same input always gives the same title.
- `src/app/api/share/route.ts` + `src/app/s/page.tsx` — stores the PNG and serves
  a share page with a correct `og:image`. Each share gets a fresh URL so X never
  caches someone else's preview.

## Share flow

1. `navigator.share({ files })` where supported — hands the real PNG to the
   native sheet. This is the path most phone users hit.
2. Otherwise upload to Blob, open `twitter.com/intent/tweet` with a link whose
   preview is the generated card.
3. If storage isn't configured, download the card and open the intent so the
   user attaches it.

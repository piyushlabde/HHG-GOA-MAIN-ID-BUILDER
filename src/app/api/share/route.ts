import { put } from "@vercel/blob";
import { NextResponse } from "next/server";

export const runtime = "edge";

export async function POST(req: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    // No store configured — the client falls back to download + manual attach.
    return NextResponse.json({ error: "storage-unavailable" }, { status: 501 });
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "no-file" }, { status: 400 });
  }
  if (file.size > 8_000_000) {
    return NextResponse.json({ error: "too-large" }, { status: 413 });
  }

  const blob = await put(`cards/${crypto.randomUUID()}.png`, file, {
    access: "public",
    contentType: "image/png",
    addRandomSuffix: false,
  });

  // A fresh share URL every time, so X never serves a cached preview of
  // somebody else's card.
  const origin = new URL(req.url).origin;
  const url = `${origin}/s?img=${encodeURIComponent(blob.url)}`;
  return NextResponse.json({ url });
}

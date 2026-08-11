const MAX_DIM = 2000;

export type Adjust = { zoom: number; dx: number; dy: number };
export const DEFAULT_ADJUST: Adjust = { zoom: 1, dx: 0, dy: 0 };

function isHeic(file: File) {
  const n = file.name.toLowerCase();
  return file.type === "image/heic" || file.type === "image/heif" || n.endsWith(".heic") || n.endsWith(".heif");
}

/**
 * iPhone photos arrive as HEIC, which canvas cannot decode. Convert first or
 * every upload from Safari silently fails.
 */
async function toDrawable(file: File): Promise<Blob> {
  if (!isHeic(file)) return file;
  const { default: heic2any } = await import("heic2any");
  const out = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.92 });
  return Array.isArray(out) ? out[0] : (out as Blob);
}

function loadBitmap(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode-failed"));
    };
    img.src = url;
  });
}

/** Cap the working image so canvas stays fast and older phones don't run out of memory. */
function downscale(img: HTMLImageElement): HTMLCanvasElement {
  const longest = Math.max(img.width, img.height);
  const k = longest > MAX_DIM ? MAX_DIM / longest : 1;
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

export async function readPhoto(file: File): Promise<HTMLCanvasElement> {
  const blob = await toDrawable(file);
  const img = await loadBitmap(blob);
  return downscale(img);
}

/**
 * Centre-weighted cover fit, so portrait, landscape and square photos all fill
 * the slot without the user being sent through a crop step first.
 */
export function fitSquare(src: HTMLCanvasElement, size: number, adj: Adjust = DEFAULT_ADJUST): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = size;
  out.height = size;
  const ctx = out.getContext("2d")!;
  const scale = (size / Math.min(src.width, src.height)) * adj.zoom;
  const w = src.width * scale;
  const h = src.height * scale;
  const x = (size - w) / 2 + adj.dx * size;
  const y = (size - h) / 2 + adj.dy * size;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, x, y, w, h);
  return out;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode-failed"))), "image/png"),
  );
}

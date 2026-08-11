import { BRAND, C, builderTitle, serial } from "./brand";

export const CARD_W = 1080;
export const CARD_H = 1712;

const PHOTO = { x: 210, y: 470, size: 660 };

type Pt = [number, number];

function qbez(p0: Pt, p1: Pt, p2: Pt, n = 48): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([
      u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
      u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
    ]);
  }
  return out;
}

function cbez(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n = 64): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([
      u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0],
      u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1],
    ]);
  }
  return out;
}

function fill(ctx: CanvasRenderingContext2D, pts: Pt[], colour: string) {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
}

/** Expand a centreline into a closed polygon using a width profile. */
function ribbon(spine: Pt[], w: (t: number) => number): Pt[] {
  const left: Pt[] = [];
  const right: Pt[] = [];
  const n = spine.length;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = spine[Math.max(i - 1, 0)];
    const b = spine[Math.min(i + 1, n - 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const L = Math.hypot(dx, dy) || 1;
    const half = w(t) / 2;
    const nx = (-dy / L) * half;
    const ny = (dx / L) * half;
    left.push([spine[i][0] + nx, spine[i][1] + ny]);
    right.push([spine[i][0] - nx, spine[i][1] - ny]);
  }
  return left.concat(right.reverse());
}

/** One leaflet: a tapered sliver widest just past its base. */
function sliver(ctx: CanvasRenderingContext2D, a: Pt, b: Pt, w: number, colour: string) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const nx = (-dy / L) * (w / 2);
  const ny = (dx / L) * (w / 2);
  const mx = a[0] + dx * 0.38;
  const my = a[1] + dy * 0.38;
  fill(ctx, [
    [a[0] + nx, a[1] + ny],
    [mx + nx * 1.15, my + ny * 1.15],
    b,
    [mx - nx * 1.15, my - ny * 1.15],
    [a[0] - nx, a[1] - ny],
  ], colour);
}

/** Compound palm frond: a thin rachis carrying swept-back leaflets. */
function frond(
  ctx: CanvasRenderingContext2D,
  base: Pt, ctrl: Pt, tip: Pt,
  leaflet: number, colour: string, n = 38, droop = 0.46,
) {
  const spine = qbez(base, ctrl, tip, n);
  for (let i = 2; i < n - 1; i++) {
    const t = i / n;
    const p = spine[i];
    const dx = spine[i + 1][0] - spine[i - 1][0];
    const dy = spine[i + 1][1] - spine[i - 1][1];
    const L = Math.hypot(dx, dy) || 1;
    const tx = dx / L;
    const ty = dy / L;
    const len = leaflet * Math.pow(Math.sin(Math.PI * Math.min(t * 1.12, 1)), 0.55);
    for (const s of [1, -1]) {
      const nx = -ty * s;
      const ny = tx * s;
      const end: Pt = [
        p[0] + nx * len - tx * len * droop * 0.35,
        p[1] + ny * len + Math.abs(len) * droop * 0.55,
      ];
      sliver(ctx, p, end, Math.max(len * 0.3, 3.4), colour);
    }
  }
  fill(ctx, ribbon(spine, (t) => 7 * (1 - 0.85 * t) + 1.5), colour);
}

function palm(
  ctx: CanvasRenderingContext2D,
  base: Pt, crown: Pt, lean: number, colour: string,
  trunkW = 16, leaflet = 64, reach = 250,
) {
  const dy = base[1] - crown[1];
  const spine = cbez(
    base,
    [base[0] + lean * 0.18, base[1] - dy * 0.42],
    [crown[0] - lean * 0.18, crown[1] + dy * 0.22],
    crown, 60,
  );
  fill(ctx, ribbon(spine, (t) => trunkW * (1 - 0.42 * t)), colour);

  const angles: [number, number][] = [
    [-168, 0.95], [-134, 1], [-100, 0.9], [-62, 0.95],
    [-24, 1], [12, 0.85], [152, 0.85], [44, 0.7],
  ];
  for (const [deg, k] of angles) {
    const a = (deg * Math.PI) / 180;
    const len = reach * k;
    const tip: Pt = [crown[0] + Math.cos(a) * len, crown[1] + Math.sin(a) * len * 0.72];
    const ctrl: Pt = [
      crown[0] + Math.cos(a) * len * 0.52,
      crown[1] + Math.sin(a) * len * 0.52 - len * 0.3,
    ];
    frond(ctx, crown, ctrl, tip, leaflet * k, colour);
  }
  ctx.fillStyle = colour;
  for (const [dx2, dy2] of [[-14, 15], [13, 19], [-1, 28]]) {
    ctx.beginPath();
    ctx.arc(crown[0] + dx2, crown[1] + dy2, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Everything behind the photo: sky, sun, horizon, four planes of palms. */
export function drawBackground(ctx: CanvasRenderingContext2D) {
  const sky = ctx.createLinearGradient(0, 0, 0, CARD_H);
  sky.addColorStop(0, C.skyTop);
  sky.addColorStop(1, C.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const sun = ctx.createRadialGradient(540, 250, 40, 540, 250, 420);
  sun.addColorStop(0, "rgba(32,158,102,0.20)");
  sun.addColorStop(1, "rgba(32,158,102,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, CARD_W, 700);

  const HZ = CARD_H - 124;
  fill(ctx, ([[0, HZ]] as Pt[]).concat(qbez([30, HZ], [140, HZ - 40], [262, HZ], 24), [[262, HZ]]), C.island);
  fill(ctx, qbez([700, HZ], [812, HZ - 30], [944, HZ], 24).concat([[944, HZ], [700, HZ]]), C.island);
  ctx.fillStyle = C.water;
  ctx.fillRect(0, HZ, CARD_W, CARD_H - HZ);

  ctx.strokeStyle = C.island;
  ctx.lineWidth = 2.2;
  for (const [dy, x0, x1, amp] of [
    [24, 70, 440, 7], [48, 540, 920, 6], [72, 130, 580, 8],
    [20, 660, 1020, 5], [94, 420, 880, 7], [116, 90, 470, 6],
  ]) {
    const y = HZ + dy;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.quadraticCurveTo((x0 + x1) / 2, y - amp, x1, y);
    ctx.stroke();
  }

  fill(ctx, [[756, HZ - 6], [846, HZ - 6], [833, HZ + 13], [769, HZ + 13]], "#031e14");
  fill(ctx, [[802, HZ - 10], [802, HZ - 70], [845, HZ - 10]], "#031e14");
  fill(ctx, [[796, HZ - 10], [796, HZ - 56], [762, HZ - 10]], "#031e14");

  palm(ctx, [150, CARD_H + 40], [272, 486], 110, C.palmFar, 15, 58, 232);
  palm(ctx, [930, CARD_H + 40], [808, 486], -110, C.palmFar, 15, 58, 232);
  palm(ctx, [78, CARD_H + 60], [168, 690], 70, C.palmNear, 19, 70, 268);
  palm(ctx, [1002, CARD_H + 60], [912, 690], -70, C.palmNear, 19, 70, 268);

  const front: [Pt, Pt, Pt, number][] = [
    [[-90, -80], [150, 20], [338, 210], 66],
    [[-90, -80], [90, 110], [218, 330], 60],
    [[-50, 30], [40, 180], [150, 392], 52],
    [[1170, -80], [930, 20], [742, 210], 66],
    [[1170, -80], [990, 110], [862, 330], 60],
    [[1130, 30], [1040, 180], [930, 392], 52],
  ];
  for (const [b, c, t, lf] of front) frond(ctx, b, c, t, lf, C.palmFront, 36);
}

export type CardData = {
  name: string;
  role: string;
  photo: HTMLCanvasElement | HTMLImageElement | null;
};

type Assets = {
  wordmark: HTMLImageElement;
  studio: HTMLImageElement;
  font: string;
  /** Pre-rendered background. The palms are expensive; draw them once. */
  bg?: HTMLCanvasElement;
};

/** Shrink type until it fits the column rather than letting it run off the card. */
function fitFont(ctx: CanvasRenderingContext2D, text: string, family: string, max: number, start: number, min: number) {
  let size = start;
  while (size > min) {
    ctx.font = `500 ${size}px ${family}`;
    if (ctx.measureText(text).width <= max) break;
    size -= 2;
  }
  return size;
}

function spaced(s: string) {
  return s.split("").join("\u2009");
}

export function drawCard(ctx: CanvasRenderingContext2D, data: CardData, a: Assets) {
  const F = a.font;
  ctx.clearRect(0, 0, CARD_W, CARD_H);
  if (a.bg) ctx.drawImage(a.bg, 0, 0);
  else drawBackground(ctx);

  const { x: PX, y: PY, size: PS } = PHOTO;

  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 1.6;
  roundRect(ctx, PX - 10, PY - 10, PS + 20, PS + 20, 16);
  ctx.stroke();

  ctx.save();
  roundRect(ctx, PX, PY, PS, PS, 10);
  ctx.clip();
  ctx.fillStyle = C.photoBg;
  ctx.fillRect(PX, PY, PS, PS);
  if (data.photo) {
    ctx.drawImage(data.photo, PX, PY, PS, PS);
  } else {
    ctx.fillStyle = C.cream;
    ctx.beginPath();
    ctx.arc(PX + PS / 2, PY + 276, 118, 0, Math.PI * 2);
    ctx.fill();
    fill(ctx, qbez([PX - 10, PY + PS + 70], [PX + PS / 2, PY + 398], [PX + PS + 10, PY + PS + 70], 40)
      .concat([[PX + PS + 10, PY + PS + 70], [PX - 10, PY + PS + 70]]), C.cream);
  }
  ctx.restore();

  ctx.strokeStyle = C.magenta;
  ctx.lineWidth = 3;
  const B = 46;
  for (const [x0, y0, x1, y1] of [
    [PX, PY + B, PX, PY], [PX, PY, PX + B, PY],
    [PX + PS - B, PY, PX + PS, PY], [PX + PS, PY, PX + PS, PY + B],
    [PX + PS, PY + PS - B, PX + PS, PY + PS], [PX + PS - B, PY + PS, PX + PS, PY + PS],
    [PX, PY + PS, PX + B, PY + PS], [PX, PY + PS - B, PX, PY + PS],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  const name = (data.name || "YOUR NAME").toUpperCase();
  const role = (data.role || "BUILDER").toUpperCase();
  const title = builderTitle(data.role || "", data.name || "");

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  const ns = fitFont(ctx, name, F, 660, 80, 32);
  ctx.font = `600 ${ns}px ${F}`;
  ctx.fillStyle = C.cream;
  ctx.fillText(name, 210, 1220);

  ctx.font = `400 24px ${F}`;
  ctx.fillStyle = C.muted;
  ctx.fillText(spaced(role).slice(0, 120), 210, 1272);

  ctx.font = `600 24px ${F}`;
  const tw = ctx.measureText(title).width;
  ctx.strokeStyle = C.magenta;
  ctx.lineWidth = 2.4;
  roundRect(ctx, 210, 1300, tw + 112, 72, 36);
  ctx.stroke();
  ctx.fillStyle = C.magenta;
  ctx.beginPath();
  ctx.arc(256, 1336, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.gold;
  ctx.textBaseline = "middle";
  ctx.fillText(title, 292, 1337);
  ctx.textBaseline = "alphabetic";

  ctx.strokeStyle = "#116844";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(210, 1428);
  ctx.lineTo(870, 1428);
  ctx.stroke();
  for (const x of [420, 660]) {
    ctx.beginPath();
    ctx.moveTo(x, 1440);
    ctx.lineTo(x, 1512);
    ctx.stroke();
  }

  const cols: [number, string, string][] = [
    [210, "ID NO.", serial(data.name || "", data.role || "")],
    [450, "BATCH", BRAND.batch],
    [690, "BOUNTIES", BRAND.bounties],
  ];
  for (const [x, label, value] of cols) {
    ctx.font = `400 15px ${F}`;
    ctx.fillStyle = C.label;
    ctx.fillText(spaced(label), x, 1462);
    ctx.font = `600 27px ${F}`;
    ctx.fillStyle = C.cream;
    ctx.fillText(value, x, 1504);
  }

  const LW = 400;
  ctx.drawImage(a.wordmark, (CARD_W - LW) / 2, 78, LW, (LW * a.wordmark.height) / a.wordmark.width);
  const SW = 104;
  ctx.drawImage(a.studio, 210, 1580, SW, (SW * a.studio.height) / a.studio.width);

  ctx.font = `600 20px ${F}`;
  ctx.fillStyle = C.gold;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillText(BRAND.hashtag, 870, 1612);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(26, 26, CARD_W - 52, CARD_H - 52);
  ctx.strokeStyle = C.goldDim;
  ctx.lineWidth = 1;
  ctx.strokeRect(44, 44, CARD_W - 88, CARD_H - 88);
}

export const PHOTO_SLOT = PHOTO;

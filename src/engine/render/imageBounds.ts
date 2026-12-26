export interface Bounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const cache = new WeakMap<HTMLImageElement, Bounds>();

/** Bounding box of the visible (non-transparent) pixels of an image. */
export function contentBounds(img: HTMLImageElement): Bounds {
  const hit = cache.get(img);
  if (hit) return hit;
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  let b: Bounds = { x0: 0, y0: 0, x1: w - 1, y1: h - 1 };
  try {
    const data = ctx.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 40) {
          if (x < x0) x0 = x;
          if (y < y0) y0 = y;
          if (x > x1) x1 = x;
          if (y > y1) y1 = y;
        }
      }
    }
    if (x1 >= 0) b = { x0, y0, x1, y1 };
  } catch {
    // tainted canvas (should not happen for same-origin assets)
  }
  cache.set(img, b);
  return b;
}

/**
 * ID-card photo handling — copied from the ID Cards Preview artifact.
 *
 * 1. Transparent PNG (background already removed) → used exactly as
 *    uploaded: no removal, no trim, no re-encode, no grayscale.
 * 2. Normal photo → MediaPipe selfie-segmentation (CDN), then a
 *    plain-background flood-fill fallback.
 * 3. If removal fails → the photo is NOT placed on the card at all
 *    (never a photo with its background on the card).
 */

const SELFIE_SEGMENTATION_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1.1675465747/selfie_segmentation.js";
const SELFIE_SEGMENTATION_BASE =
  "https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1.1675465747/";

export const PHOTO_BG_FAILED_MESSAGE =
  "The background of this photo couldn't be removed, so the photo wasn't placed. Try a clear photo with your face towards the camera, or upload a transparent PNG with no background.";

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Photo couldn't be loaded."));
    img.src = src;
  });
}

function drawScaled(img, maxSide) {
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  return { canvas, ctx, w, h };
}

/**
 * True when >1% of sampled pixels are transparent (alpha < 128).
 * Sampled on a copy scaled to max 512px, every 4th pixel.
 */
export function hasTransparency(img) {
  const { canvas, ctx, w, h } = drawScaled(img, 512);
  void canvas;
  const data = ctx.getImageData(0, 0, w, h).data;
  let transparent = 0;
  let sampled = 0;
  for (let i = 3; i < data.length; i += 16) {
    sampled++;
    if (data[i] < 128) transparent++;
  }
  return sampled > 0 && transparent / sampled > 0.01;
}

/** Trim to the bounding box of pixels with alpha > 24 (+~1.5% padding). Null when empty. */
function trimCanvas(canvas) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const { width: w, height: h } = canvas;
  const data = ctx.getImageData(0, 0, w, h).data;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const pad = Math.round(Math.max(w, h) * 0.015);
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad);
  maxY = Math.min(h - 1, maxY + pad);
  if (minX === 0 && minY === 0 && maxX === w - 1 && maxY === h - 1) return canvas;
  const out = document.createElement("canvas");
  out.width = maxX - minX + 1;
  out.height = maxY - minY + 1;
  out.getContext("2d").drawImage(canvas, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

/* ------------------------- MediaPipe segmentation ------------------------- */

let selfieSegmentationPromise = null;
let segInstance = null;

function loadSelfieSegmentation() {
  if (selfieSegmentationPromise) return selfieSegmentationPromise;
  selfieSegmentationPromise = new Promise((resolve, reject) => {
    if (window.SelfieSegmentation) return resolve(window.SelfieSegmentation);
    const script = document.createElement("script");
    script.src = SELFIE_SEGMENTATION_URL;
    script.crossOrigin = "anonymous";
    const timer = setTimeout(() => reject(new Error("segmentation library timed out")), 20000);
    script.onload = () => {
      clearTimeout(timer);
      if (window.SelfieSegmentation) resolve(window.SelfieSegmentation);
      else reject(new Error("segmentation library unavailable"));
    };
    script.onerror = () => {
      clearTimeout(timer);
      reject(new Error("segmentation library unavailable"));
    };
    document.head.appendChild(script);
  });
  // A failed load must be retryable next time — don't cache the rejection.
  selfieSegmentationPromise.catch(() => { selfieSegmentationPromise = null; });
  return selfieSegmentationPromise;
}

/** Transparency check on an already-scaled canvas (same 1% rule). */
function hasTransparencyCanvas(canvas) {
  const data = canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data;
  let clear = 0;
  const total = canvas.width * canvas.height;
  for (let i = 3; i < data.length; i += 16) if (data[i] < 128) clear++;
  return clear > (total / 4) * 0.01;
}

/** Apply a segmentation mask to a canvas. Null when the kept fraction looks wrong. */
function applyMask(src, maskImg) {
  const w = src.width;
  const h = src.height;
  const mask = document.createElement("canvas");
  mask.width = w;
  mask.height = h;
  const mctx = mask.getContext("2d", { willReadFrequently: true });
  mctx.drawImage(maskImg, 0, 0, w, h);
  const mData = mctx.getImageData(0, 0, w, h).data;
  // If the mask carries real alpha, use it; otherwise read brightness.
  let soft = 0;
  for (let i = 3; i < mData.length; i += 16) if (mData[i] < 250) soft++;
  const useAlpha = soft > ((w * h) / 4) * 0.02;
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const octx = out.getContext("2d", { willReadFrequently: true });
  octx.drawImage(src, 0, 0);
  const img = octx.getImageData(0, 0, w, h);
  const d = img.data;
  let kept = 0;
  for (let i = 0; i < d.length; i += 4) {
    const m = useAlpha
      ? mData[i + 3] / 255
      : (0.299 * mData[i] + 0.587 * mData[i + 1] + 0.114 * mData[i + 2]) / 255;
    let f = (m - 0.32) / 0.38;
    f = f < 0 ? 0 : f > 1 ? 1 : f;
    f = f * f * (3 - 2 * f);
    d[i + 3] = Math.round(d[i + 3] * f);
    if (d[i + 3] > 24) kept++;
  }
  const frac = kept / (w * h);
  if (frac < 0.02 || frac > 0.98) return null;
  octx.putImageData(img, 0, 0);
  return out;
}

/**
 * Cut the person out with MediaPipe selfie-segmentation (shared
 * instance). Resolves the mask image; rejects on timeout / no mask.
 */
async function segmentPerson(src) {
  await loadSelfieSegmentation();
  return new Promise((resolve, reject) => {
    if (!segInstance) {
      segInstance = new window.SelfieSegmentation({
        locateFile: (file) => `${SELFIE_SEGMENTATION_BASE}${file}`,
      });
      segInstance.setOptions({ modelSelection: 0 });
    }
    let done = false;
    const timer = setTimeout(() => {
      if (!done) {
        done = true;
        reject(new Error("segmentation timed out"));
      }
    }, 45000);
    segInstance.onResults((res) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (res && res.segmentationMask) resolve(res.segmentationMask);
      else reject(new Error("no mask returned"));
    });
    segInstance.send({ image: src }).catch((err) => {
      if (!done) {
        done = true;
        clearTimeout(timer);
        reject(err);
      }
    });
  });
}

/**
 * Segment a scaled canvas: mask → trim. Returns a PNG data URL,
 * or null when the mask is unusable.
 */
async function removePhotoBackground(img) {
  const src = drawScaled(img, 1024).canvas;
  if (hasTransparencyCanvas(src)) {
    const trimmed = trimCanvas(src);
    return trimmed ? trimmed.toDataURL("image/png") : null;
  }
  try {
    const mask = await segmentPerson(src);
    const cut = applyMask(src, mask);
    if (cut) {
      const trimmed = trimCanvas(cut);
      if (trimmed) return trimmed.toDataURL("image/png");
    }
  } catch (err) {
    console.warn("Photo segmentation failed:", err?.message || err);
  }
  const flooded = floodRemove(src);
  if (!flooded) return null;
  const trimmed = trimCanvas(flooded);
  return trimmed ? trimmed.toDataURL("image/png") : null;
}

/* ------------------------- flood-fill fallback ------------------------- */

function colorDist(a, b) {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Plain-background removal on a scaled canvas: average the four corner
 * colours as the background, flood-fill from the edges. Returns the
 * canvas with background pixels cleared, or null when the removed
 * fraction looks wrong.
 */
function floodRemove(src) {
  const w = src.width;
  const h = src.height;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(src, 0, 0);
  const imgData = ctx.getImageData(0, 0, w, h);
  const px = imgData.data;
  const at = (x, y) => {
    const i = (y * w + x) * 4;
    return [px[i], px[i + 1], px[i + 2]];
  };
  const corners = [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]];
  const bg = [0, 1, 2].map(
    (c) => (at(corners[0][0], corners[0][1])[c] + at(corners[1][0], corners[1][1])[c] + at(corners[2][0], corners[2][1])[c] + at(corners[3][0], corners[3][1])[c]) / 4
  );

  const removed = new Uint8Array(w * h);
  const stack = [];
  const pushEdge = (x, y) => {
    if (colorDist(at(x, y), bg) < 70) stack.push([x, y]);
  };
  for (let x = 0; x < w; x++) { pushEdge(x, 0); pushEdge(x, h - 1); }
  for (let y = 0; y < h; y++) { pushEdge(0, y); pushEdge(w - 1, y); }

  let removedCount = 0;
  while (stack.length) {
    const [x, y] = stack.pop();
    const idx = y * w + x;
    if (removed[idx]) continue;
    const c = at(x, y);
    if (colorDist(c, bg) >= 120) continue;
    removed[idx] = 1;
    removedCount++;
    const neighbours = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
    for (const [nx, ny] of neighbours) {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const nIdx = ny * w + nx;
      if (removed[nIdx]) continue;
      if (colorDist(at(nx, ny), c) < 26) stack.push([nx, ny]);
    }
  }
  const removedFraction = removedCount / (w * h);
  if (removedFraction < 0.05 || removedFraction > 0.95) return null;
  for (let i = 0; i < w * h; i++) {
    if (removed[i]) px[i * 4 + 3] = 0;
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/* ------------------------- main entry ------------------------- */

/**
 * Process an uploaded photo file for the ID card.
 * Resolves { dataUrl, cutout } — cutout=true means the original
 * transparent PNG is used as-is (in colour). Throws with
 * PHOTO_BG_FAILED_MESSAGE when the background can't be removed.
 */
export async function processIdPhoto(file) {
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("Please choose an image file.");
  }
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Photo couldn't be read."));
    reader.readAsDataURL(file);
  });
  const img = await loadImage(dataUrl);

  // Already background-free → use exactly as uploaded.
  if (hasTransparency(img)) return { dataUrl, cutout: true };

  // Try segmentation, then the flood-fill fallback.
  const cut = await removePhotoBackground(img);
  if (cut) return { dataUrl: cut, cutout: false };
  throw new Error(PHOTO_BG_FAILED_MESSAGE);
}

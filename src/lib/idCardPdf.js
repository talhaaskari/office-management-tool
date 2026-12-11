/**
 * ID-card PDF — 2 pages, 54x86 mm (credit-card size), front p.1, back p.2.
 *
 * Both faces are redrawn on a 1080x1720 canvas (same geometry as the
 * on-screen card) and embedded as JPEGs via jsPDF. Mirrors the
 * ID Cards Preview artifact's buildPdf().
 */
import { jsPDF } from "jspdf";
import { PEACE_LOGO_DATA_URI } from "./peaceLogo.js";
import {
  CARD_CANVAS_W,
  CARD_CANVAS_H,
  CARD_TERMS,
  CARD_SITE,
  slugifyName,
} from "../config/idCards.js";

const W = CARD_CANVAS_W;
const H = CARD_CANVAS_H;
/** U = 1% of card width — the artifact's cqw unit. */
const U = W / 100;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Logo couldn't be loaded."));
    img.src = src;
  });
}

let whiteLogoPromise = null;
/** Peace logo re-whitened (white fill via source-in), like the artifact. */
function whiteLogo() {
  if (!whiteLogoPromise) {
    whiteLogoPromise = loadImage(PEACE_LOGO_DATA_URI).then((img) => {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, c.width, c.height);
      return c;
    });
  }
  return whiteLogoPromise;
}

async function ensureFonts() {
  try {
    await Promise.all([
      document.fonts.load("700 100px Antonio"),
      document.fonts.load("600 100px Antonio"),
      document.fonts.load("800 100px Poppins"),
      document.fonts.load("700 100px Poppins"),
      document.fonts.load("600 100px Poppins"),
    ]);
    await document.fonts.ready;
  } catch {
    // Fonts fall back to system sans — the card still draws.
  }
}

function gradient165(ctx) {
  const g = ctx.createLinearGradient(W * 0.37, 0, W * 0.63, H);
  g.addColorStop(0, "#3d1478");
  g.addColorStop(0.72, "#2a0a54");
  g.addColorStop(1, "#2a0a54");
  return g;
}

function gradient170(ctx) {
  const g = ctx.createLinearGradient(W * 0.42, 0, W * 0.58, H);
  g.addColorStop(0, "#3d1478");
  g.addColorStop(1, "#2a0a54");
  return g;
}

function stripGradient(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#8336c2");
  g.addColorStop(0.48, "#5b21b6");
  g.addColorStop(1, "#1e34c8");
  return g;
}

function pillGradient(ctx, x, w) {
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, "#7e2fb8");
  g.addColorStop(1, "#1e34c8");
  return g;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Vertical text reading bottom-to-top; (cx, yBottom) is its bottom end. */
function drawVerticalText(ctx, text, cx, yBottom, font, color, letterSpacingPx) {
  ctx.save();
  ctx.font = font;
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${letterSpacingPx}px`;
  const tw = ctx.measureText(text).width;
  ctx.translate(cx, yBottom - tw / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  ctx.restore();
  return tw;
}

function drawLogoHeader(ctx, logo, x, y) {
  const imgSize = 9.5 * U;
  const gap = 2.2 * U;
  ctx.font = `800 ${4.4 * U}px Poppins, sans-serif`;
  const peaceW = ctx.measureText("peace").width;
  ctx.font = `600 ${2.3 * U}px Poppins, sans-serif`;
  const prodW = ctx.measureText("PRODUCTION").width;
  const textW = Math.max(peaceW, prodW);
  const totalW = imgSize + gap + textW;
  const startX = x - totalW;
  ctx.drawImage(logo, startX, y, imgSize, imgSize);
  const tx = startX + imgSize + gap;
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = `800 ${4.4 * U}px Poppins, sans-serif`;
  ctx.fillText("peace", tx, y + 4.4 * U * 0.95);
  ctx.font = `600 ${2.3 * U}px Poppins, sans-serif`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${0.26 * 2.3 * U}px`;
  ctx.fillText("PRODUCTION", tx, y + 4.4 * U * 0.95 + 2.3 * U * 1.4);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}

function drawPhotoArea(ctx, photo, cutout, displayName) {
  const areaX = 0.17 * W;
  const areaW = 0.83 * W;
  const areaBottom = H - 8 * U;
  const areaH = 0.68 * H;
  if (photo) {
    const iw = photo.naturalWidth;
    const ih = photo.naturalHeight;
    const scale = Math.min(areaW / iw, areaH / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = areaX + (areaW - dw) / 2;
    const dy = areaBottom - dh;
    ctx.save();
    if (!cutout) ctx.filter = "grayscale(1) contrast(1.06)";
    ctx.shadowColor = "rgba(10,2,30,0.55)";
    ctx.shadowBlur = 18 * U * 0.1;
    ctx.shadowOffsetY = 10 * U * 0.1;
    ctx.drawImage(photo, dx, dy, dw, dh);
    ctx.restore();
    return;
  }
  // Initials avatar fallback.
  const r = (47 * U) / 2;
  const cx = areaX + areaW / 2;
  const cy = areaBottom - 30 * U - r;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 30 * U * 0.1;
  ctx.shadowOffsetY = 14 * U * 0.1;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "#ede9fe";
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#5b21b6";
  ctx.font = `800 ${16 * U}px Poppins, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length === 0 ? "?" : parts.length === 1 ? parts[0].slice(0, 2).toUpperCase() : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  ctx.fillText(initials, cx, cy + U);
}

function drawFrontCanvas(canvas, { name, roleLabel, staffId, photo, cutout }) {
  const ctx = canvas.getContext("2d");
  const displayName = (name || "").trim() || "Your Name";
  const longName = displayName.length > 14;

  ctx.fillStyle = gradient165(ctx);
  ctx.fillRect(0, 0, W, H);

  // Watermark: faint oversized white logo, top-right.
  return whiteLogo().then((logo) => {
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.drawImage(logo, W - 65 * U + 14 * U, 7 * U, 65 * U, 65 * U);
    ctx.restore();

    // Left strip + vertical role + ID.
    ctx.fillStyle = stripGradient(ctx);
    ctx.fillRect(0, 0, 0.17 * W, H);
    drawVerticalText(
      ctx, roleLabel.toUpperCase(), 0.085 * W, H / 2,
      `600 ${7.6 * U}px Antonio, sans-serif`, "#ffffff", 0.22 * 7.6 * U
    );
    drawVerticalText(
      ctx, staffId, 0.085 * W, H - 13 * U,
      `600 ${2.7 * U}px Poppins, sans-serif`, "rgba(255,255,255,0.85)", 0.18 * 2.7 * U
    );

    // Header logo (top-right).
    drawLogoHeader(ctx, logo, W - 5.5 * U, 5.5 * U);

    // Photo.
    drawPhotoArea(ctx, photo, cutout, displayName);

    // Bottom fade + name + role pill.
    const fadeTop = H - 55 * U;
    const fade = ctx.createLinearGradient(0, fadeTop, 0, H);
    fade.addColorStop(0, "rgba(22,6,48,0)");
    fade.addColorStop(0.58, "rgba(22,6,48,0.88)");
    fade.addColorStop(1, "rgba(22,6,48,0.88)");
    ctx.fillStyle = fade;
    ctx.fillRect(0.17 * W, fadeTop, 0.83 * W, H - fadeTop);

    const nameSize = longName ? 7.6 * U : 11 * U;
    // Baseline: 14.5cqw bottom padding + pill (3 + 2x1.4) + 2.8cqw gap.
    const nameY = H - 14.5 * U - (3 * U + 2 * 1.4 * U) - 2.8 * U;
    ctx.save();
    ctx.translate(0.17 * W + 0.83 * W / 2, nameY);
    ctx.transform(1, 0, Math.tan((-6 * Math.PI) / 180), 1, 0, 0);
    ctx.font = `700 ${nameSize}px Antonio, sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(displayName.toUpperCase(), 0, 0);
    ctx.restore();

    // Role pill.
    const pillFont = `600 ${3 * U}px Poppins, sans-serif`;
    ctx.font = pillFont;
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${0.16 * 3 * U}px`;
    const pillTextW = ctx.measureText(roleLabel.toUpperCase()).width;
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
    const pillW = pillTextW + 2 * 4.5 * U;
    const pillH = 3 * U + 2 * 1.4 * U;
    const pillX = 0.17 * W + (0.83 * W - pillW) / 2;
    const pillY = H - 14.5 * U - pillH;
    ctx.fillStyle = pillGradient(ctx, pillX, pillW);
    roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.font = pillFont;
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${0.16 * 3 * U}px`;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(roleLabel.toUpperCase(), pillX + pillW / 2, pillY + pillH / 2 + 0.3 * U);
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
    return canvas;
  });
}

function drawBackCanvas(canvas, { staffId, qrModules }) {
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = gradient170(ctx);
  ctx.fillRect(0, 0, W, H);

  return whiteLogo().then((logo) => {
    // Header logo, top-left.
    const imgSize = 9.5 * U;
    const gap = 2.2 * U;
    const lx = 8 * U;
    const ly = 5.5 * U;
    ctx.drawImage(logo, lx, ly, imgSize, imgSize);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = `800 ${4.4 * U}px Poppins, sans-serif`;
    ctx.fillText("peace", lx + imgSize + gap, ly + 4.4 * U * 0.95);
    ctx.font = `600 ${2.3 * U}px Poppins, sans-serif`;
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${0.26 * 2.3 * U}px`;
    ctx.fillText("PRODUCTION", lx + imgSize + gap, ly + 4.4 * U * 0.95 + 2.3 * U * 1.4);
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";

    // QR box.
    const qrSize = 30 * U;
    const qrX = (W - qrSize) / 2;
    const qrY = 24 * U;
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, qrX, qrY, qrSize, qrSize, 2.5 * U);
    ctx.fill();
    if (qrModules) {
      const n = qrModules.length;
      const quiet = 4;
      const total = n + quiet * 2;
      const pad = 2.2 * U;
      const mod = (qrSize - pad * 2) / total;
      ctx.fillStyle = "#141414";
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if (qrModules[y][x]) {
            ctx.fillRect(qrX + pad + (x + quiet) * mod, qrY + pad + (y + quiet) * mod, mod + 0.5, mod + 0.5);
          }
        }
      }
    }

    // VERIFY pill.
    const verifyFont = `700 ${3.2 * U}px Poppins, sans-serif`;
    ctx.font = verifyFont;
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${0.22 * 3.2 * U}px`;
    const vTextW = ctx.measureText("VERIFY").width;
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
    const vW = vTextW + 2 * 6.5 * U;
    const vH = 3.2 * U + 2 * 1.5 * U;
    const vX = (W - vW) / 2;
    const vY = qrY + qrSize + 3 * U;
    ctx.fillStyle = pillGradient(ctx, vX, vW);
    roundRect(ctx, vX, vY, vW, vH, vH / 2);
    ctx.fill();
    ctx.font = verifyFont;
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${0.22 * 3.2 * U}px`;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("VERIFY", vX + vW / 2, vY + vH / 2 + 0.3 * U);
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";

    // Terms.
    let ty = vY + vH + 5 * U;
    ctx.textAlign = "center";
    ctx.font = `700 ${2.8 * U}px Poppins, sans-serif`;
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${0.18 * 2.8 * U}px`;
    ctx.fillStyle = "#ffffff";
    ctx.fillText("Terms & Conditions".toUpperCase(), W / 2, ty);
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
    ty += 2.8 * U * 1.6;
    ctx.font = `${2.45 * U}px Poppins, sans-serif`;
    ctx.textAlign = "left";
    const lineH = 2.45 * U * 1.45;
    const termsLeft = 8 * U;
    const termsWidth = W - 16 * U;
    const lines = [...CARD_TERMS, `ID ${staffId}.`];
    for (const line of lines) {
      ctx.fillStyle = "#c4b5fd";
      ctx.fillText("•", termsLeft, ty);
      ctx.fillStyle = "rgba(255,255,255,0.82)";
      ctx.fillText(line, termsLeft + 3.2 * U, ty, termsWidth - 3.2 * U);
      ty += lineH;
    }

    // MEDIA band (bottom 29%).
    const bandTop = H * 0.71;
    const band = ctx.createLinearGradient(0, bandTop, 0, H);
    band.addColorStop(0, "#8336c2");
    band.addColorStop(0.52, "#5b21b6");
    band.addColorStop(1, "#1e34c8");
    ctx.fillStyle = band;
    ctx.fillRect(0, bandTop, W, H - bandTop);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = `700 ${25 * U}px Antonio, sans-serif`;
    ctx.textBaseline = "middle";
    ctx.fillText("MEDIA", W / 2, bandTop + (H - bandTop) / 2 - 1.8 * U);
    ctx.font = `${2.8 * U}px Poppins, sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.fillText(CARD_SITE, W / 2, bandTop + (H - bandTop) / 2 + 25 * U * 0.42 + 1.8 * U);
    return canvas;
  });
}

function makeCanvas() {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  return c;
}

/**
 * Build + download the 2-page ID-card PDF (54x86 mm, front p.1, back p.2).
 * `photo` is a loaded HTMLImageElement (or null); `qrModules` the QR matrix.
 */
export async function downloadIdCardPdf({ name, roleLabel, staffId, photo, cutout, qrModules }) {
  await ensureFonts();
  const front = await drawFrontCanvas(makeCanvas(), { name, roleLabel, staffId, photo, cutout });
  const back = await drawBackCanvas(makeCanvas(), { staffId, qrModules });
  const doc = new jsPDF({ unit: "mm", format: [54, 86], orientation: "portrait" });
  doc.addImage(front.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 54, 86);
  doc.addPage([54, 86], "portrait");
  doc.addImage(back.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 54, 86);
  doc.save(`${slugifyName(name)}-id-card.pdf`);
}

/**
 * ID-card PDF — 2 pages, 54x86 mm (credit-card size), front p.1, back p.2.
 *
 * Both faces are redrawn on a 1080x1720 canvas (same geometry as the
 * on-screen card) and embedded as JPEGs via jsPDF. Matches the video
 * sample: white front with pastel photo backdrop + micro-labels,
 * pastel iridescent back with avatar, details and QR bottom-right.
 */
import { jsPDF } from "jspdf";
import {
  CARD_CANVAS_W,
  CARD_CANVAS_H,
  CARD_SITE,
  pastelFor,
  staffNumber,
  slugifyName,
} from "../config/idCards.js";

const W = CARD_CANVAS_W;
const H = CARD_CANVAS_H;
/** U = 1% of card width — the artifact's cqw unit. */
const U = W / 100;

async function ensureFonts() {
  try {
    await Promise.all([
      document.fonts.load("800 100px Poppins"),
      document.fonts.load("700 100px Poppins"),
      document.fonts.load("600 100px Poppins"),
      document.fonts.load("500 100px Poppins"),
    ]);
    await document.fonts.ready;
  } catch {
    // Fonts fall back to system sans — the card still draws.
  }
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

function initialsOf(displayName) {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function setTracking(ctx, px) {
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${px}px`;
}

function drawMicroLabels(ctx, left, right, color) {
  ctx.font = `600 ${2.6 * U}px Poppins, sans-serif`;
  setTracking(ctx, 0.14 * 2.6 * U);
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(left.toUpperCase(), 5.5 * U, 5.5 * U + 2.6 * U);
  ctx.textAlign = "right";
  ctx.fillText(right.toUpperCase(), W - 5.5 * U, 5.5 * U + 2.6 * U);
  ctx.textAlign = "left";
  setTracking(ctx, 0);
}

/** Front photo area: pastel rounded rect + photo (or initials avatar). */
function drawPhotoArea(ctx, photo, cutout, displayName, pastel) {
  const x = 5.5 * U;
  const y = 5.5 * U + 2.6 * U + 3.5 * U;
  const w = W - 11 * U;
  const h = 0.5 * H;
  const r = 3.5 * U;
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, pastel.from);
  g.addColorStop(1, pastel.to);
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  if (photo) {
    const iw = photo.naturalWidth;
    const ih = photo.naturalHeight;
    const scale = Math.min(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = x + (w - dw) / 2;
    const dy = y + h - dh;
    if (!cutout) ctx.filter = "grayscale(1) contrast(1.06)";
    ctx.drawImage(photo, dx, dy, dw, dh);
  } else {
    const cr = 17 * U;
    const cx = x + w / 2;
    const cy = y + h - 8 * U - cr;
    ctx.save();
    ctx.shadowColor = "rgba(15,23,42,0.14)";
    ctx.shadowBlur = 22 * U * 0.1;
    ctx.shadowOffsetY = 10 * U * 0.1;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#374151";
    ctx.font = `800 ${12 * U}px Poppins, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initialsOf(displayName), cx, cy + U);
  }
  ctx.restore();
  return y + h;
}

function drawFrontCanvas(canvas, { name, roleLabel, staffId, photo, cutout }) {
  const ctx = canvas.getContext("2d");
  const displayName = (name || "").trim() || "Your Name";
  const longName = displayName.length > 14;
  const num = `#${staffNumber(staffId)}`;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  drawMicroLabels(ctx, "Profile / Studio", num, "#9ca3af");

  const photoBottom = drawPhotoArea(ctx, photo, cutout, displayName, pastelFor(staffId));

  // Bold dark name + grey role.
  const nameSize = longName ? 6.4 * U : 8.4 * U;
  const nameBaseline = photoBottom + 4 * U + nameSize;
  ctx.font = `800 ${nameSize}px Poppins, sans-serif`;
  ctx.fillStyle = "#111827";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(displayName, 5.5 * U, nameBaseline);
  ctx.font = `500 ${3.6 * U}px Poppins, sans-serif`;
  ctx.fillStyle = "#6b7280";
  ctx.fillText(roleLabel, 5.5 * U, nameBaseline + 1.2 * U + 3.6 * U);

  // Bottom row: VIEW PROFILE left, black dot right.
  const footBaseline = H - 6 * U;
  ctx.font = `600 ${2.6 * U}px Poppins, sans-serif`;
  setTracking(ctx, 0.14 * 2.6 * U);
  ctx.fillStyle = "#9ca3af";
  ctx.fillText("View Profile".toUpperCase(), 5.5 * U, footBaseline);
  setTracking(ctx, 0);
  ctx.beginPath();
  ctx.arc(W - 5.5 * U - 2 * U, footBaseline - 1 * U, 2 * U, 0, Math.PI * 2);
  ctx.fillStyle = "#111827";
  ctx.fill();
  return canvas;
}

function drawQr(ctx, qrModules, x, y, size, pad) {
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, x, y, size, size, 2.5 * U);
  ctx.fill();
  if (!qrModules) return;
  const n = qrModules.length;
  const quiet = 4;
  const total = n + quiet * 2;
  const mod = (size - pad * 2) / total;
  ctx.fillStyle = "#141414";
  for (let yy = 0; yy < n; yy++) {
    for (let xx = 0; xx < n; xx++) {
      if (qrModules[yy][xx]) {
        ctx.fillRect(x + pad + (xx + quiet) * mod, y + pad + (yy + quiet) * mod, mod + 0.5, mod + 0.5);
      }
    }
  }
}

function drawBackCanvas(canvas, { name, roleLabel, staffId, photo, cutout, qrModules }) {
  const ctx = canvas.getContext("2d");
  const displayName = (name || "").trim() || "Your Name";
  const num = `#${staffNumber(staffId)}`;

  // Soft pastel iridescent gradient (pink -> blue -> mint).
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#fbcfe8");
  bg.addColorStop(0.42, "#e0e7ff");
  bg.addColorStop(0.58, "#c7d2fe");
  bg.addColorStop(1, "#a7f3d0");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  drawMicroLabels(ctx, "Profile / ID", num, "#6b7280");

  // Avatar + name + role.
  const headTop = 5.5 * U + 2.6 * U + 5 * U;
  const ar = 7 * U;
  const acx = 6 * U + ar;
  const acy = headTop + ar;
  ctx.save();
  ctx.beginPath();
  ctx.arc(acx, acy, ar, 0, Math.PI * 2);
  ctx.clip();
  if (photo) {
    // Cover-crop the photo into the circle (top-anchored).
    const iw = photo.naturalWidth;
    const ih = photo.naturalHeight;
    const scale = Math.max((2 * ar) / iw, (2 * ar) / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    if (!cutout) ctx.filter = "grayscale(1) contrast(1.06)";
    ctx.drawImage(photo, acx - dw / 2, acy - dh / 2, dw, dh);
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(acx - ar, acy - ar, 2 * ar, 2 * ar);
    ctx.fillStyle = "#374151";
    ctx.font = `800 ${5 * U}px Poppins, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initialsOf(displayName), acx, acy + 0.5 * U);
  }
  ctx.restore();

  const tx = 6 * U + 2 * ar + 4 * U;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = `800 ${6.2 * U}px Poppins, sans-serif`;
  ctx.fillStyle = "#111827";
  ctx.fillText(displayName, tx, headTop + 6.2 * U);
  ctx.font = `500 ${3.4 * U}px Poppins, sans-serif`;
  ctx.fillStyle = "#4b5563";
  ctx.fillText(roleLabel, tx, headTop + 6.2 * U + 0.8 * U + 3.4 * U);

  // Details.
  const detailsTop = headTop + 2 * ar + 6 * U;
  ctx.font = `500 ${3.3 * U}px Poppins, sans-serif`;
  ctx.fillStyle = "#374151";
  const lineH = 3.3 * U * 1.9;
  const details = [`Staff ID  ${staffId}`, "Peace Production", "Islamabad, Pakistan"];
  details.forEach((line, i) => {
    ctx.fillText(line, 6 * U, detailsTop + 3.3 * U + i * lineH);
  });

  // Bottom: LET'S CONNECT + site (left), QR bottom-right.
  const footBottom = H - 6 * U;
  ctx.font = `500 ${3.2 * U}px Poppins, sans-serif`;
  ctx.fillStyle = "#4b5563";
  ctx.fillText(CARD_SITE, 6 * U, footBottom);
  ctx.font = `700 ${2.8 * U}px Poppins, sans-serif`;
  setTracking(ctx, 0.16 * 2.8 * U);
  ctx.fillStyle = "#111827";
  ctx.fillText("Let's Connect".toUpperCase(), 6 * U, footBottom - 3.2 * U - 1 * U - 2.8 * U);
  setTracking(ctx, 0);

  const qrSize = 27 * U;
  drawQr(ctx, qrModules, W - 6 * U - qrSize, footBottom - qrSize, qrSize, 2 * U);
  return canvas;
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
  const front = drawFrontCanvas(makeCanvas(), { name, roleLabel, staffId, photo, cutout });
  const back = drawBackCanvas(makeCanvas(), { name, roleLabel, staffId, photo, cutout, qrModules });
  const doc = new jsPDF({ unit: "mm", format: [54, 86], orientation: "portrait" });
  doc.addImage(front.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 54, 86);
  doc.addPage([54, 86], "portrait");
  doc.addImage(back.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 54, 86);
  doc.save(`${slugifyName(name)}-id-card.pdf`);
}

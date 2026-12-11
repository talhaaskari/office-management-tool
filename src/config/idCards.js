/**
 * ID CARD CONFIG — "Make Your Card" (staff ID cards).
 *
 * Design copied from the video sample ("Meet the people" hanging
 * cards): white front, soft pastel photo backdrop, micro-labels,
 * pastel iridescent back with QR bottom-right, 54x86 mm card,
 * 2-page PDF. QR opens the portal's public verify page.
 *
 * Roles: only Developer is live by default. The admin can enable more
 * roles from Branding & Theme ("ID Cards — live roles"); the list is
 * stored in workspace_settings.id_card_roles_live (see
 * supabase/id-card-roles.sql). Until that SQL has run, the admin's
 * choice is kept on their own device (localStorage) and applies there;
 * running the SQL makes it apply for everyone.
 */

export const CARD_W_MM = 54;
export const CARD_H_MM = 86;
/** PDF points: 54x86 mm at 72dpi */
export const CARD_W_PT = 153.07;
export const CARD_H_PT = 243.78;
/** Canvas redraw size for the PDF (same as the preview artifact) */
export const CARD_CANVAS_W = 1080;
export const CARD_CANVAS_H = 1720;

/** The 10 card roles. `key` matches the job title in config/jobs.js. */
export const CARD_ROLES = [
  { key: "developer", label: "Developer" },
  { key: "hr", label: "HR" },
  { key: "creative head", label: "Creative Head" },
  { key: "project manager", label: "Project Manager" },
  { key: "video editor", label: "Video Editor" },
  { key: "graphic designer", label: "Graphic Designer" },
  { key: "ai content creator", label: "AI Content Creator" },
  { key: "social media manager", label: "Social Media Manager" },
  { key: "intern", label: "Intern" },
  { key: "ai agent", label: "AI Agent" },
];

export const DEFAULT_LIVE_ROLES = ["developer"];

export const DEFAULT_CARD_NAME = "Your Name";
export const DEFAULT_CARD_ROLE = "developer";
export const DEFAULT_CARD_ID = "PS-1000";

/** Staff ID numbers start here: the first newly assigned card is PS-1000. */
export const STAFF_ID_START = 1000;

/** Display form of a staff ID number, e.g. 1000 -> "PS-1000". */
export function formatStaffId(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return "—";
  return `PS-${String(Math.trunc(num)).padStart(3, "0")}`;
}

/** Number form for the sample's "#01" micro-label, e.g. "PS-1000" -> "1000". */
export function staffNumber(staffId) {
  const digits = String(staffId || "").replace(/\D/g, "");
  return digits || "—";
}

/**
 * Soft pastel backdrops for the front photo area (sample: pink, yellow,
 * lavender, mint, peach). Picked deterministically from the staff
 * number so each member keeps the same backdrop everywhere.
 */
export const PASTEL_BACKDROPS = [
  { from: "#fbcfe8", to: "#f9a8d4" }, // pink
  { from: "#fde68a", to: "#fcd34d" }, // yellow
  { from: "#ddd6fe", to: "#c4b5fd" }, // lavender
  { from: "#a7f3d0", to: "#6ee7b7" }, // mint
  { from: "#fed7aa", to: "#fdba74" }, // peach
];

export function pastelFor(staffId) {
  const digits = String(staffId || "").replace(/\D/g, "");
  const n = digits ? parseInt(digits, 10) : 0;
  return PASTEL_BACKDROPS[((n % PASTEL_BACKDROPS.length) + PASTEL_BACKDROPS.length) % PASTEL_BACKDROPS.length];
}

/** Back-card terms, verbatim from the preview (4th line is dynamic). */
export const CARD_TERMS = [
  "Property of Peace Production — non-transferable.",
  "Wear visibly on duty; misuse or lending is prohibited.",
  "If found, return to I-8/1, Street 7, Islamabad.",
];

export const CARD_RETURN_ADDRESS = "I-8/1, Street 7, Islamabad";
export const CARD_SITE = "peaceproduction.com.pk";

/**
 * What the card QR encodes: the portal's own public verification page.
 * Scanning a card opens /verify/<profile-id>, which looks the member
 * up in employee_verifications and shows name / title / status.
 * (The preview artifact encoded a text payload instead, but the portal
 * has a real verify page — see supabase/employee-verification.sql —
 * so the QR links straight to it.)
 */
export function verifyUrlFor(profileId) {
  return `https://peace-production-staff.vercel.app/verify/${profileId}`;
}

export function slugifyName(name) {
  const s = String(name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s || "peace-id-card";
}

export function initialsFor(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

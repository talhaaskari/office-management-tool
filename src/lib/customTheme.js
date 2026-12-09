/**
 * Custom theme colors — admin-picked Primary + Accent hex colors.
 *
 * When the workspace accent is "custom", these helpers derive the full
 * accent palette (the same --accent-* variables index.css defines for the
 * presets) from the two hex values and set them as inline styles on
 * <html>. Inline styles beat the [data-accent="..."] stylesheet rules,
 * so the custom palette wins; clearing them restores the preset rules.
 *
 * When the accent is a preset, no inline vars are set — the stylesheet
 * rules apply cleanly. When the custom hex values are missing/invalid,
 * nothing is set either, so the page falls back to the :root (cobalt)
 * values instead of breaking.
 */

/** Strict #rrggbb check used by the Branding admin form. */
export const HEX_RE = /^#[0-9a-fA-F]{6}$/;

/** Accept "#rrggbb" or "rrggbb" (any case); returns normalized "#rrggbb" or null. */
export function normalizeHex(value) {
  const v = String(value || "").trim();
  const hex = v.startsWith("#") ? v : `#${v}`;
  return HEX_RE.test(hex) ? hex.toLowerCase() : null;
}

export const CUSTOM_ACCENT_VARS = [
  "--accent-50",
  "--accent-100",
  "--accent-400",
  "--accent-500",
  "--accent-600",
  "--accent-700",
  "--accent-gradient",
  "--glow-1",
  "--glow-2",
];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex([r, g, b]) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** Mix a hex color toward white (t>0) or black (t<0); t in [-1, 1]. */
function mix(hex, t) {
  const [r, g, b] = hexToRgb(hex);
  const target = t >= 0 ? 255 : 0;
  const k = Math.abs(t);
  return rgbToHex([r + (target - r) * k, g + (target - g) * k, b + (target - b) * k]);
}

function rgba(hex, alpha) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Set the full accent palette on `root` (document.documentElement) from
 * the admin's Primary + Accent colors. Returns false when either color
 * is missing/invalid (caller then leaves the preset/base vars alone).
 */
export function applyCustomAccentVars(root, primary, accent) {
  const p = normalizeHex(primary);
  const a = normalizeHex(accent);
  if (!p || !a) return false;
  const vars = {
    "--accent-50": mix(p, 0.95),
    "--accent-100": mix(p, 0.88),
    "--accent-400": mix(p, 0.35),
    "--accent-500": p,
    "--accent-600": mix(p, -0.18),
    "--accent-700": mix(p, -0.32),
    "--accent-gradient": `linear-gradient(135deg, ${p}, ${a})`,
    "--glow-1": rgba(p, 0.22),
    "--glow-2": rgba(a, 0.16),
  };
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  return true;
}

/** Remove any custom accent vars so the preset stylesheet rules apply cleanly. */
export function clearCustomAccentVars(root) {
  CUSTOM_ACCENT_VARS.forEach((k) => root.style.removeProperty(k));
}

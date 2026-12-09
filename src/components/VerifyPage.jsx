import { useEffect, useState } from "react";
import { ShieldCheck, ShieldX, Clock, Info, Loader2 } from "lucide-react";
import { supabase } from "../lib/supabase.js";
import { PEACE_LOGO_DATA_URI } from "../lib/peaceLogo.js";
import { BRAND } from "../config/brand.js";

/**
 * Public QR employee-verification page — /verify/<profile-uuid>
 *
 * Anonymous page: no login, no AppProvider theme/branding state.
 * It sets its own styling (dark #111 background, green #1da952 for
 * VERIFIED) and reads ONLY the six public columns of
 * employee_verifications (id, name, title, photo_url, status,
 * updated_at) — never select("*"). No email, phone, role or
 * permissions are ever exposed here.
 *
 * States:
 *  - loading     → spinner while the lookup runs
 *  - verified    → row found + status 'active'
 *  - inactive    → row found + status 'inactive' ("No longer employed")
 *  - not-found   → no row, or malformed UUID in the URL
 *  - unavailable → query error (e.g. table not created yet, network)
 *                  — raw error text is never shown to the visitor
 */

const UUID_PATH = /^\/verify\/([0-9a-fA-F-]{36})\/?$/;
const VERIFIED_GREEN = "#1da952";

const FONT_DISPLAY = "'Antonio', 'Plus Jakarta Sans', system-ui, sans-serif";
const FONT_BODY = "'Poppins', 'Plus Jakarta Sans', system-ui, sans-serif";

function initialsFor(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatCheckedAt(date) {
  const day = date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const time = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `Checked ${day}, ${time}`;
}

export default function VerifyPage() {
  const [status, setStatus] = useState("loading");
  const [row, setRow] = useState(null);
  const [checkedAt, setCheckedAt] = useState(null);

  useEffect(() => {
    const match = window.location.pathname.match(UUID_PATH);
    if (!match) {
      setStatus("not-found");
      setCheckedAt(new Date());
      return;
    }
    const uuid = match[1];
    let cancelled = false;

    // 8s lookup timeout: a slow network must not leave the visitor
    // on the spinner — it falls through to "unavailable" instead.
    const lookup = supabase
      .from("employee_verifications")
      .select("id,name,title,photo_url,status,updated_at")
      .eq("id", uuid)
      .maybeSingle();
    const timeout = new Promise((resolve) =>
      setTimeout(
        () => resolve({ data: null, error: new Error("lookup timed out") }),
        8000
      )
    );
    Promise.race([lookup, timeout]).then(({ data, error }) => {
        if (cancelled) return;
        const now = new Date();
        if (error) {
          // e.g. table missing (SQL not run yet) or network failure —
          // never leak the raw error to the visitor.
          console.error("Employee verification lookup failed:", error);
          setStatus("unavailable");
        } else if (!data) {
          setStatus("not-found");
        } else if (data.status === "active") {
          setRow(data);
          setStatus("verified");
        } else {
          setRow(data);
          setStatus("inactive");
        }
        setCheckedAt(now);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const verified = status === "verified";
  const inactive = status === "inactive";
  const notFound = status === "not-found";
  const unavailable = status === "unavailable";
  const loading = status === "loading";

  const badge = verified
    ? {
        icon: <ShieldCheck size={20} />,
        label: "VERIFIED",
        bg: VERIFIED_GREEN,
        fg: "#ffffff",
        sub: "Active Employee — Peace Production",
      }
    : inactive
      ? {
          icon: <ShieldX size={20} />,
          label: "NOT VERIFIED",
          bg: "#dc2626",
          fg: "#ffffff",
          sub: "No longer employed",
        }
      : notFound
        ? {
            icon: <ShieldX size={20} />,
            label: "NO RECORD FOUND",
            bg: "#dc2626",
            fg: "#ffffff",
            sub: "Not a verified employee",
          }
        : unavailable
          ? {
              icon: <Info size={20} />,
              label: "VERIFICATION UNAVAILABLE",
              bg: "#475569",
              fg: "#ffffff",
              sub: "Verification unavailable right now — please try again later.",
            }
          : null;

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{ backgroundColor: "#111111", fontFamily: FONT_BODY }}
    >
      <div className="w-full max-w-md">
        {/* Brand header */}
        <div className="flex flex-col items-center text-center mb-6">
          <img
            src={PEACE_LOGO_DATA_URI}
            alt="Peace Production"
            className="h-16 w-auto mb-4"
          />
          <h1
            className="text-2xl tracking-wide text-white"
            style={{ fontFamily: FONT_DISPLAY, fontWeight: 600 }}
          >
            {BRAND.legalName}
          </h1>
          <p className="text-sm mt-1" style={{ color: "#9ca3af" }}>
            {BRAND.tagline} · Employee Verification
          </p>
        </div>

        {/* Status card */}
        <div
          className="rounded-3xl p-6 sm:p-8 text-center border"
          style={{
            backgroundColor: "#1a1d24",
            borderColor: "rgba(255,255,255,0.08)",
          }}
        >
          {loading ? (
            <div className="flex flex-col items-center gap-4 py-8">
              <Loader2 size={32} className="animate-spin" style={{ color: VERIFIED_GREEN }} />
              <p className="text-sm font-medium" style={{ color: "#9ca3af" }}>
                Verifying employee…
              </p>
            </div>
          ) : (
            <>
              {/* Status badge */}
              <div
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold tracking-wider"
                style={{ backgroundColor: badge.bg, color: badge.fg }}
              >
                {badge.icon}
                {badge.label}
              </div>

              {/* Person (verified / inactive only) */}
              {(verified || inactive) && row && (
                <div className="mt-6 flex flex-col items-center">
                  {row.photo_url ? (
                    <img
                      src={row.photo_url}
                      alt={row.name}
                      className="h-24 w-24 rounded-full object-cover border-4"
                      style={{ borderColor: verified ? VERIFIED_GREEN : "#dc2626" }}
                    />
                  ) : (
                    <div
                      className="h-24 w-24 rounded-full flex items-center justify-center text-3xl font-bold text-white border-4"
                      style={{
                        backgroundColor: verified ? VERIFIED_GREEN : "#dc2626",
                        borderColor: verified ? VERIFIED_GREEN : "#dc2626",
                        fontFamily: FONT_DISPLAY,
                      }}
                    >
                      {initialsFor(row.name)}
                    </div>
                  )}
                  <h2
                    className="text-2xl text-white mt-4"
                    style={{ fontFamily: FONT_DISPLAY, fontWeight: 600 }}
                  >
                    {row.name}
                  </h2>
                  <p className="text-base mt-1" style={{ color: "#d1d5db" }}>
                    {row.title}
                  </p>
                </div>
              )}

              {/* Status line */}
              <p
                className="text-sm mt-5"
                style={{ color: verified ? "#bbf7d0" : "#fca5a5" }}
              >
                {badge.sub}
              </p>

              {/* Check time */}
              {checkedAt && (
                <p
                  className="flex items-center justify-center gap-1.5 text-xs mt-4"
                  style={{ color: "#6b7280" }}
                >
                  <Clock size={13} />
                  {formatCheckedAt(checkedAt)}
                </p>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-xs mt-6" style={{ color: "#6b7280" }}>
          {BRAND.legalName} · {BRAND.footerCredit}
        </p>
      </div>
    </div>
  );
}

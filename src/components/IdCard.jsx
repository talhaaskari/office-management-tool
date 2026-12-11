import { CARD_TERMS, CARD_SITE, initialsFor } from "../config/idCards.js";
import { PEACE_LOGO_DATA_URI } from "../lib/peaceLogo.js";
import "./IdCard.css";

/**
 * Staff ID card — front + back, copied from the
 * "Peace Staff — ID Cards Preview" artifact.
 *
 * All inner sizes use container-query units (cqw = 1% of card width);
 * the .idc-scene wrapper sets container-type: inline-size.
 * `qrModules` is a 2D boolean array from lib/qrCode.js.
 */
export function IdCardFront({ name, roleLabel, staffId, photo, cutout }) {
  const displayName = (name || "").trim() || "Your Name";
  const longName = displayName.length > 14;
  return (
    <div className="idc-card idc-front">
      {/* left vertical strip */}
      <div className="idc-strip">
        <span className="idc-strip-role">{roleLabel}</span>
        <span className="idc-strip-id">{staffId}</span>
      </div>
      {/* faint oversized logo watermark, top-right */}
      <img className="idc-watermark" src={PEACE_LOGO_DATA_URI} alt="" aria-hidden="true" />
      {/* header logo */}
      <div className="idc-logo">
        <img src={PEACE_LOGO_DATA_URI} alt="Peace Production" />
        <span className="idc-logo-text">
          <span className="idc-logo-name">peace</span>
          <span className="idc-logo-sub">PRODUCTION</span>
        </span>
      </div>
      {/* photo area */}
      <div className="idc-photo">
        {photo ? (
          <img
            src={photo}
            alt={displayName}
            className={cutout ? "idc-photo-img idc-cutout" : "idc-photo-img idc-segmented"}
          />
        ) : (
          <div className="idc-avatar">{initialsFor(displayName)}</div>
        )}
      </div>
      {/* name + role pill */}
      <div className="idc-front-bottom">
        <div className={`idc-name ${longName ? "idc-name-long" : ""}`}>{displayName}</div>
        <span className="idc-role-pill">{roleLabel}</span>
      </div>
    </div>
  );
}

export function IdCardBack({ staffId, qrModules }) {
  return (
    <div className="idc-card idc-back">
      <div className="idc-back-top">
        <div className="idc-logo idc-logo-static">
          <img src={PEACE_LOGO_DATA_URI} alt="Peace Production" />
          <span className="idc-logo-text">
            <span className="idc-logo-name">peace</span>
            <span className="idc-logo-sub">PRODUCTION</span>
          </span>
        </div>
        <div className="idc-qrbox">
          {qrModules ? <QrSvg modules={qrModules} /> : <div className="idc-qr-empty">QR</div>}
        </div>
        <span className="idc-verify-pill">VERIFY</span>
        <div className="idc-terms">
          <div className="idc-terms-title">Terms &amp; Conditions</div>
          <ul>
            {CARD_TERMS.map((t) => (
              <li key={t}>{t}</li>
            ))}
            <li>ID {staffId}.</li>
          </ul>
        </div>
      </div>
      <div className="idc-band">
        <div className="idc-band-media">MEDIA</div>
        <div className="idc-band-site">{CARD_SITE}</div>
      </div>
    </div>
  );
}

/** QR modules (2D boolean array) as a crisp SVG, with a quiet zone. */
export function QrSvg({ modules }) {
  const n = modules.length;
  const quiet = 4;
  const size = n + quiet * 2;
  const rects = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (modules[y][x]) {
        rects.push(<rect key={`${x}-${y}`} x={x + quiet} y={y + quiet} width="1" height="1" />);
      }
    }
  }
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="idc-qr-svg"
      shapeRendering="crispEdges"
      role="img"
      aria-label="Verification QR code"
    >
      <rect x="0" y="0" width={size} height={size} fill="#ffffff" />
      <g fill="#141414">{rects}</g>
    </svg>
  );
}

/** One card face inside a sized scene wrapper (for previews). */
export function IdCardScene({ children, className = "" }) {
  return <div className={`idc-scene ${className}`}>{children}</div>;
}

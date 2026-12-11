import { CARD_SITE, initialsFor, pastelFor, staffNumber } from "../config/idCards.js";
import "./IdCard.css";

/**
 * Staff ID card — front + back, matching the video sample
 * ("Meet the people" hanging cards).
 *
 * FRONT: white card, micro-labels ("PROFILE / STUDIO" left, "#1000"
 * right), big photo area on a soft pastel backdrop, bold dark name,
 * grey role, bottom row "VIEW PROFILE" + black dot.
 *
 * BACK: soft pastel iridescent gradient, "PROFILE / ID" label,
 * avatar + name + role, small details, "LET'S CONNECT" + site,
 * QR code bottom-right. No MEDIA band, no terms.
 *
 * All inner sizes use container-query units (cqw = 1% of card width);
 * the .idc-scene wrapper sets container-type: inline-size.
 * `qrModules` is a 2D boolean array from lib/qrCode.js.
 */
export function IdCardFront({ name, roleLabel, staffId, photo, cutout }) {
  const displayName = (name || "").trim() || "Your Name";
  const longName = displayName.length > 14;
  const pastel = pastelFor(staffId);
  return (
    <div className="idc-card idc-front">
      {/* micro-labels */}
      <div className="idc-micro">
        <span>Profile / Studio</span>
        <span>#{staffNumber(staffId)}</span>
      </div>
      {/* photo area on a soft pastel backdrop */}
      <div
        className="idc-photo-area"
        style={{ background: `linear-gradient(150deg, ${pastel.from}, ${pastel.to})` }}
      >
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
      {/* name + role */}
      <div className={`idc-name ${longName ? "idc-name-long" : ""}`}>{displayName}</div>
      <div className="idc-role">{roleLabel}</div>
      {/* bottom row */}
      <div className="idc-front-foot">
        <span>View Profile</span>
        <span className="idc-dot" aria-hidden="true" />
      </div>
    </div>
  );
}

export function IdCardBack({ name, roleLabel, staffId, photo, qrModules }) {
  const displayName = (name || "").trim() || "Your Name";
  return (
    <div className="idc-card idc-back">
      {/* micro-labels */}
      <div className="idc-micro idc-micro-dark">
        <span>Profile / ID</span>
        <span>#{staffNumber(staffId)}</span>
      </div>
      {/* avatar + name + role */}
      <div className="idc-back-head">
        {photo ? (
          <img src={photo} alt="" aria-hidden="true" className="idc-back-avatar-img" />
        ) : (
          <div className="idc-back-avatar">{initialsFor(displayName)}</div>
        )}
        <div className="idc-back-who">
          <div className="idc-back-name">{displayName}</div>
          <div className="idc-back-role">{roleLabel}</div>
        </div>
      </div>
      {/* details */}
      <div className="idc-back-details">
        <div>Staff ID&nbsp;&nbsp;{staffId}</div>
        <div>Peace Production</div>
        <div>Islamabad, Pakistan</div>
      </div>
      {/* connect + QR bottom-right */}
      <div className="idc-back-foot">
        <div className="idc-connect">
          <div className="idc-connect-title">Let&rsquo;s Connect</div>
          <div className="idc-connect-site">{CARD_SITE}</div>
        </div>
        <div className="idc-qrbox">
          {qrModules ? <QrSvg modules={qrModules} /> : <div className="idc-qr-empty">QR</div>}
        </div>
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

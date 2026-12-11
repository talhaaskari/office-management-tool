import { useEffect, useMemo, useRef, useState } from "react";
import { Upload, Download, RotateCw, Clock } from "lucide-react";
import { useApp } from "../store/AppContext.jsx";
import { IdCardFront, IdCardBack, IdCardScene } from "./IdCard.jsx";
import {
  CARD_ROLES,
  DEFAULT_CARD_NAME,
  formatStaffId,
  verifyUrlFor,
} from "../config/idCards.js";
import { matchJobTitle } from "../config/jobs.js";
import { qrModulesFor } from "../lib/qrCode.js";
import { processIdPhoto, PHOTO_BG_FAILED_MESSAGE } from "../lib/idCardPhoto.js";
import { downloadIdCardPdf } from "../lib/idCardPdf.js";

/**
 * "Make Your Card" — staff make their own ID card.
 *
 * Only ONE input: the photo upload. Everything else comes from the
 * member's own profile (filled at sign-up / approval) — name, job
 * title and staff ID are auto-filled, nothing is typed here and
 * nothing is invented: a missing field shows "—".
 *
 * Staff ID: kept if the member already has one, otherwise the next
 * number from PS-1000 up (highest existing + 1, min 1000) — assigned
 * once via AppContext.ensureStaffId() and saved to their profile.
 *
 * The moment the photo is on, the front/back preview and the PDF
 * download are ready — no extra step, no form submit. Only the
 * Developer role is live for now; the other 9 roles show Coming
 * Soon and their PDF stays locked until the admin enables the role.
 *
 * Staff only ever see their own card: everything here is the
 * signed-in member's own profile, nothing about any other member
 * is shown.
 */
export default function IdCardMaker() {
  const { currentUser, branding, theme, pushToast, ensureStaffId } = useApp();
  const dark = theme.mode === "dark";
  const liveRoles = branding.idCardRolesLive || ["developer"];

  const [photo, setPhoto] = useState(null); // { dataUrl, cutout } | null
  const [photoImg, setPhotoImg] = useState(null); // loaded Image for the PDF
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState("");
  const [photoMsgError, setPhotoMsgError] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [staffIdNum, setStaffIdNum] = useState(
    typeof currentUser?.staffId === "number" ? currentUser.staffId : null
  );
  const [staffIdSaved, setStaffIdSaved] = useState(true);
  const [staffIdBusy, setStaffIdBusy] = useState(false);
  const fileRef = useRef(null);
  const assignedRef = useRef(false);

  // Name + job straight from the member's own profile.
  const displayName = (currentUser?.name || "").trim();
  const jobKey = matchJobTitle(currentUser?.title);
  const cardRole = CARD_ROLES.find((r) => r.key === jobKey);
  const roleLabel = cardRole?.label || (currentUser?.title || "").trim() || "—";
  const roleIsLive = !!cardRole && liveRoles.includes(cardRole.key);
  const displayId = staffIdNum != null ? formatStaffId(staffIdNum) : "—";

  // Assign the staff ID once (first open): keep the saved one, or take
  // the next number from PS-1000 up and save it to the profile.
  useEffect(() => {
    if (!currentUser?.id || assignedRef.current) return;
    assignedRef.current = true;
    if (typeof currentUser.staffId === "number") {
      setStaffIdNum(currentUser.staffId);
      return;
    }
    setStaffIdBusy(true);
    ensureStaffId()
      .then(({ id, saved }) => {
        if (typeof id === "number") setStaffIdNum(id);
        setStaffIdSaved(saved);
      })
      .catch(() => {
        setStaffIdNum(1000);
        setStaffIdSaved(false);
      })
      .finally(() => setStaffIdBusy(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  // The QR opens the portal's public verify page for the signed-in
  // member (employee_verifications row = their profile id).
  const payload = currentUser?.id ? verifyUrlFor(currentUser.id) : "";
  const qrModules = useMemo(() => {
    if (!payload) return null;
    try {
      return qrModulesFor(payload);
    } catch (e) {
      console.error("QR build failed:", e);
      return null;
    }
  }, [payload]);

  const onPhotoFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoBusy(true);
    setPhotoMsg("Removing background…");
    setPhotoMsgError(false);
    setStatus("");
    try {
      const result = await processIdPhoto(file);
      const img = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error("Photo couldn't be loaded."));
        im.src = result.dataUrl;
      });
      setPhoto(result);
      setPhotoImg(img);
      setPhotoMsgError(false);
      setPhotoMsg(
        result.cutout
          ? "Photo added — a transparent photo is used exactly as it is. Your card and PDF are ready."
          : "Photo added — background removed. Your card and PDF are ready."
      );
    } catch (err) {
      setPhoto(null);
      setPhotoImg(null);
      setPhotoMsg(err?.message || PHOTO_BG_FAILED_MESSAGE);
      setPhotoMsgError(true);
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = () => {
    setPhoto(null);
    setPhotoImg(null);
    setPhotoMsg("");
    setPhotoMsgError(false);
    setStatus("");
  };

  const pdfBlockReason =
    !displayName
      ? "Your profile has no name — ask the admin to add your name, then make your card."
      : !roleIsLive
        ? `Your role (${roleLabel}) is Coming Soon — you'll be able to download the PDF once the admin makes this role live.`
        : !photo
          ? "Upload your photo first — then your card and PDF will be ready."
          : !qrModules
            ? "The QR code couldn't be created — please try again."
            : "";
  const pdfReady = !pdfBlockReason && !pdfBusy;

  const onDownloadPdf = async () => {
    if (!pdfReady) {
      setStatus(pdfBlockReason || "The PDF isn't ready yet.");
      return;
    }
    setPdfBusy(true);
    setStatus("");
    try {
      await downloadIdCardPdf({
        name: displayName || DEFAULT_CARD_NAME,
        roleLabel,
        staffId: displayId,
        photo: photoImg,
        cutout: !!photo?.cutout,
        qrModules,
      });
      setStatus("PDF downloaded — front on the first page, back on the second.");
      pushToast("ID card PDF downloaded");
    } catch (err) {
      console.error("PDF failed:", err);
      setStatus("The PDF couldn't be created. Please try again.");
    } finally {
      setPdfBusy(false);
    }
  };

  const cardProps = {
    name: displayName || DEFAULT_CARD_NAME,
    roleLabel,
    staffId: displayId,
    photo: photo?.dataUrl || null,
    cutout: !!photo?.cutout,
  };

  return (
    <div>
      <div className="mb-5">
        <h2 className={`text-xl font-extrabold ${dark ? "text-white" : "text-slate-900"}`}>Make Your Card</h2>
        <p className={`text-sm ${dark ? "text-slate-400" : "text-slate-500"}`}>
          Just upload your photo — your name, role and ID will fill in automatically from your profile, and your card and PDF will be ready right away.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        {/* photo upload + your details */}
        <div className="glass rounded-3xl p-6">
          {/* auto-filled from the member's own profile */}
          <div className={`rounded-2xl border px-4 py-3 mb-5 text-sm ${dark ? "border-white/10 bg-white/5" : "border-slate-200 bg-slate-50"}`}>
            <div className="flex items-center justify-between gap-3 py-1">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${dark ? "text-slate-500" : "text-slate-400"}`}>Name</span>
              <span className={`font-bold ${dark ? "text-white" : "text-slate-900"}`}>{displayName || "—"}</span>
            </div>
            <div className="flex items-center justify-between gap-3 py-1">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${dark ? "text-slate-500" : "text-slate-400"}`}>Role</span>
              <span className={`font-bold flex items-center gap-2 ${dark ? "text-white" : "text-slate-900"}`}>
                {roleLabel}
                {roleIsLive ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">Live</span>
                ) : (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-400 flex items-center gap-1">
                    <Clock size={10} /> Coming Soon
                  </span>
                )}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-1">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${dark ? "text-slate-500" : "text-slate-400"}`}>Staff ID</span>
              <span className={`font-bold font-mono ${dark ? "text-white" : "text-slate-900"}`}>
                {staffIdBusy ? "Assigning ID…" : displayId}
              </span>
            </div>
            {!staffIdSaved && staffIdNum != null && (
              <p className={`text-xs mt-2 ${dark ? "text-amber-400" : "text-amber-600"}`}>
                This ID isn't saved yet — run supabase/id-card-ids.sql, then reopen this page and the same ID will be saved.
              </p>
            )}
            <p className={`text-xs mt-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>
              These details come from your profile — ask the admin to change them.
            </p>
          </div>

          <label className={`block text-[11px] font-bold uppercase tracking-wider mb-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>
            Upload your photo
          </label>
          <div className="flex gap-2 flex-wrap items-center">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={photoBusy}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold accent-gradient-bg text-white flex items-center gap-2 disabled:opacity-50"
            >
              <Upload size={15} /> {photoBusy ? "Removing background…" : photo ? "Upload another photo" : "Choose a photo"}
            </button>
            {photo && (
              <button
                type="button"
                onClick={removePhoto}
                className={`px-4 py-2.5 rounded-xl text-sm font-semibold border ${dark ? "border-white/10 text-slate-300 hover:bg-white/5" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
              >
                Remove photo
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPhotoFile} />
          </div>
          <p className={`text-xs mt-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>
            A transparent PNG will be used exactly as it is. For a regular photo, the background will be removed automatically — if it can't be removed, the photo won't be placed.
          </p>
          {photoMsg && (
            <p className={`text-sm font-medium mt-3 ${photoMsgError ? "text-rose-500" : "text-emerald-500"}`}>{photoMsg}</p>
          )}

          <div className="flex gap-2 flex-wrap mt-5">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold border flex items-center gap-2 ${dark ? "border-white/10 text-slate-200 hover:bg-white/5" : "border-slate-200 text-slate-700 hover:bg-slate-50"}`}
            >
              <RotateCw size={15} /> {flipped ? "View front" : "View back"}
            </button>
            <button
              type="button"
              onClick={onDownloadPdf}
              disabled={!pdfReady}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold accent-gradient-bg text-white flex items-center gap-2 disabled:opacity-50"
            >
              <Download size={15} /> {pdfBusy ? "Creating PDF…" : "Download PDF"}
            </button>
          </div>
          {pdfBlockReason && (
            <p className={`text-sm font-medium mt-3 ${dark ? "text-amber-400" : "text-amber-600"}`}>{pdfBlockReason}</p>
          )}
          {status && (
            <p className={`text-sm font-medium mt-3 ${status.startsWith("PDF downloaded") ? "text-emerald-500" : "text-rose-500"}`}>{status}</p>
          )}
        </div>

        {/* live preview — hanging card, like the reference:
            wire + clip, gentle sway, hover shimmer, click to flip */}
        <div className="flex flex-col items-center gap-4">
          <div className="idc-hanger">
            <div className="idc-wire" aria-hidden="true" />
            <div className="idc-swing anim-idc-sway">
              <div className="idc-string" aria-hidden="true" />
              <div className="idc-flip-wrap">
                <div
                  className="idc-flip"
                  onClick={() => setFlipped((f) => !f)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setFlipped((f) => !f);
                    }
                  }}
                  aria-label={flipped ? "Show card front" : "Show card back"}
                >
                  <div className={`idc-flip-inner ${flipped ? "is-flipped" : ""}`}>
                    <div className="idc-face idc-face-front">
                      <IdCardScene className="idc-scene-fill">
                        <IdCardFront {...cardProps} />
                      </IdCardScene>
                    </div>
                    <div className="idc-face idc-face-back">
                      <IdCardScene className="idc-scene-fill">
                        <IdCardBack
                          name={displayName || DEFAULT_CARD_NAME}
                          roleLabel={roleLabel}
                          staffId={displayId}
                          photo={photo?.dataUrl || null}
                          cutout={!!photo?.cutout}
                          qrModules={qrModules}
                        />
                      </IdCardScene>
                    </div>
                  </div>
                </div>
                <span className="idc-clip" aria-hidden="true" />
              </div>
            </div>
            <p className="idc-hint">Hover to shimmer · Click / tap to flip</p>
          </div>
          <p className={`text-xs ${dark ? "text-slate-500" : "text-slate-400"}`}>
            {flipped ? "Back — Profile & QR" : "Front"}
          </p>
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className={`text-sm font-semibold underline underline-offset-4 ${dark ? "text-slate-300" : "text-slate-600"}`}
          >
            {flipped ? "View front" : "View back"}
          </button>
        </div>
      </div>
    </div>
  );
}

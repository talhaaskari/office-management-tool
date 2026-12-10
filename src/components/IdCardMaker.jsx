import { useMemo, useRef, useState } from "react";
import { Upload, Download, RotateCw, Check, Clock } from "lucide-react";
import { useApp } from "../store/AppContext.jsx";
import { IdCardFront, IdCardBack, IdCardScene } from "./IdCard.jsx";
import {
  CARD_ROLES,
  DEFAULT_CARD_NAME,
  DEFAULT_CARD_ROLE,
  DEFAULT_CARD_ID,
  verifyUrlFor,
} from "../config/idCards.js";
import { qrModulesFor } from "../lib/qrCode.js";
import { processIdPhoto, PHOTO_BG_FAILED_MESSAGE } from "../lib/idCardPhoto.js";
import { downloadIdCardPdf } from "../lib/idCardPdf.js";

/**
 * "Apna Card Banao" — staff make their own ID card.
 *
 * Role grid (only live roles selectable; the rest show Coming Soon),
 * name + staff ID, photo upload (transparent PNG as-is, otherwise
 * background removal — never a photo with its background on the card),
 * live front/back preview, and a 2-page PDF download (54x86 mm).
 *
 * Staff only ever see their own card: the name is prefilled from the
 * signed-in profile, and nothing about any other member is shown here.
 */
export default function IdCardMaker() {
  const { currentUser, branding, theme, pushToast } = useApp();
  const dark = theme.mode === "dark";
  const liveRoles = branding.idCardRolesLive || ["developer"];

  const [roleKey, setRoleKey] = useState(DEFAULT_CARD_ROLE);
  const [name, setName] = useState(currentUser?.name || "");
  const [staffId, setStaffId] = useState("");
  const [photo, setPhoto] = useState(null); // { dataUrl, cutout } | null
  const [photoImg, setPhotoImg] = useState(null); // loaded Image for the PDF
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState("");
  const [flipped, setFlipped] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [status, setStatus] = useState("");
  const nameRef = useRef(null);
  const fileRef = useRef(null);

  const role = CARD_ROLES.find((r) => r.key === roleKey) || CARD_ROLES[0];
  const displayName = (name || "").trim() || DEFAULT_CARD_NAME;
  const displayId = (staffId || "").trim() || DEFAULT_CARD_ID;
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
    setPhotoMsg("Background remove ho raha hai…");
    setStatus("");
    try {
      const result = await processIdPhoto(file);
      const img = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error("Photo load nahi ho saki."));
        im.src = result.dataUrl;
      });
      setPhoto(result);
      setPhotoImg(img);
      setPhotoMsg(
        result.cutout
          ? "Photo lag gayi — background ke baghair wali jaisi thi waisi hi."
          : "Photo lag gayi — background remove kar diya gaya."
      );
    } catch (err) {
      setPhoto(null);
      setPhotoImg(null);
      setPhotoMsg(err?.message || PHOTO_BG_FAILED_MESSAGE);
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = () => {
    setPhoto(null);
    setPhotoImg(null);
    setPhotoMsg("");
  };

  const onDownloadPdf = async () => {
    if (!displayName || displayName === DEFAULT_CARD_NAME) {
      setStatus("Pehle apna naam likho, phir PDF download karo.");
      nameRef.current?.focus();
      return;
    }
    if (!liveRoles.includes(roleKey)) {
      setStatus("Pehle koi live role chuno.");
      return;
    }
    if (!qrModules) {
      setStatus("QR nahi ban saka — dobara try karo.");
      return;
    }
    setPdfBusy(true);
    setStatus("");
    try {
      await downloadIdCardPdf({
        name: displayName,
        roleLabel: role.label,
        staffId: displayId,
        photo: photoImg,
        cutout: !!photo?.cutout,
        qrModules,
      });
      setStatus("PDF download ho gaya — front pehle page par hai, back doosre page par.");
      pushToast("ID card PDF downloaded");
    } catch (err) {
      console.error("PDF failed:", err);
      setStatus("PDF nahi ban saka. Dobara try karo.");
    } finally {
      setPdfBusy(false);
    }
  };

  const cardProps = {
    name: displayName,
    roleLabel: role.label,
    staffId: displayId,
    photo: photo?.dataUrl || null,
    cutout: !!photo?.cutout,
  };

  return (
    <div>
      <div className="mb-5">
        <h2 className={`text-xl font-extrabold ${dark ? "text-white" : "text-slate-900"}`}>Apna Card Banao</h2>
        <p className={`text-sm ${dark ? "text-slate-400" : "text-slate-500"}`}>
          Apni pic upload karo, naam aur ID likho — card tayyar ho jayega, phir PDF download kar lo.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        {/* form */}
        <div className="glass rounded-3xl p-6">
          <label className={`block text-[11px] font-bold uppercase tracking-wider mb-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>
            Role chuno
          </label>
          <div className="grid grid-cols-2 gap-2 mb-5">
            {CARD_ROLES.map((r) => {
              const live = liveRoles.includes(r.key);
              const selected = roleKey === r.key;
              return (
                <button
                  key={r.key}
                  type="button"
                  disabled={!live}
                  onClick={() => setRoleKey(r.key)}
                  className={`px-3 py-2.5 rounded-xl text-sm font-semibold border text-left transition flex items-center justify-between gap-2 ${
                    selected
                      ? "border-transparent text-white accent-gradient-bg"
                      : live
                        ? dark ? "border-white/10 text-slate-200 hover:bg-white/5" : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        : dark ? "border-white/5 text-slate-600" : "border-slate-100 text-slate-400"
                  }`}
                >
                  <span>{r.label}</span>
                  {live ? (
                    selected ? <Check size={14} /> : <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">Live</span>
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-400 flex items-center gap-1">
                      <Clock size={10} /> Coming Soon
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <label className={`block text-[11px] font-bold uppercase tracking-wider mb-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>
            Apna naam
          </label>
          <input
            ref={nameRef}
            className={`w-full px-4 py-3 rounded-2xl border text-sm font-semibold mb-4 outline-none ${
              dark ? "bg-white/5 border-white/10 text-white placeholder:text-slate-500" : "bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
            }`}
            placeholder="Masalan: Ali Raza"
            value={name}
            maxLength={28}
            onChange={(e) => setName(e.target.value)}
          />

          <label className={`block text-[11px] font-bold uppercase tracking-wider mb-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>
            ID number
          </label>
          <input
            className={`w-full px-4 py-3 rounded-2xl border text-sm font-semibold mb-4 outline-none font-mono ${
              dark ? "bg-white/5 border-white/10 text-white placeholder:text-slate-500" : "bg-white border-slate-200 text-slate-900 placeholder:text-slate-400"
            }`}
            placeholder="Masalan: PS-010"
            value={staffId}
            maxLength={12}
            onChange={(e) => setStaffId(e.target.value)}
          />

          <label className={`block text-[11px] font-bold uppercase tracking-wider mb-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>
            Pic upload karo
          </label>
          <div className="flex gap-2 flex-wrap items-center">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={photoBusy}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold accent-gradient-bg text-white flex items-center gap-2 disabled:opacity-50"
            >
              <Upload size={15} /> {photoBusy ? "Background remove ho raha hai…" : photo ? "Doosri pic lagao" : "Pic chuno"}
            </button>
            {photo && (
              <button
                type="button"
                onClick={removePhoto}
                className={`px-4 py-2.5 rounded-xl text-sm font-semibold border ${dark ? "border-white/10 text-slate-300 hover:bg-white/5" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
              >
                Pic hatao
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPhotoFile} />
          </div>
          <p className={`text-xs mt-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>
            Background ke baghair wali transparent PNG jaisi hai waisi hi lagegi. Aam photo ka background khud remove ho jayega — na hate to pic nahi lagegi.
          </p>
          {photoMsg && (
            <p className={`text-sm font-medium mt-3 ${photoMsg.startsWith("Is pic") ? "text-rose-500" : "text-emerald-500"}`}>{photoMsg}</p>
          )}

          <div className="flex gap-2 flex-wrap mt-5">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold border flex items-center gap-2 ${dark ? "border-white/10 text-slate-200 hover:bg-white/5" : "border-slate-200 text-slate-700 hover:bg-slate-50"}`}
            >
              <RotateCw size={15} /> {flipped ? "Front dekho" : "Back dekho"}
            </button>
            <button
              type="button"
              onClick={onDownloadPdf}
              disabled={pdfBusy}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold accent-gradient-bg text-white flex items-center gap-2 disabled:opacity-50"
            >
              <Download size={15} /> {pdfBusy ? "PDF ban raha hai…" : "PDF download karo"}
            </button>
          </div>
          {status && (
            <p className={`text-sm font-medium mt-3 ${status.startsWith("PDF download ho gaya") ? "text-emerald-500" : "text-rose-500"}`}>{status}</p>
          )}
        </div>

        {/* live preview */}
        <div className="flex flex-col items-center gap-4">
          <div key={flipped ? "back" : "front"} className="anim-scene" onClick={() => setFlipped((f) => !f)} style={{ cursor: "pointer" }}>
            <IdCardScene>
              {flipped ? (
                <IdCardBack staffId={displayId} qrModules={qrModules} />
              ) : (
                <IdCardFront {...cardProps} />
              )}
            </IdCardScene>
          </div>
          <p className={`text-xs ${dark ? "text-slate-500" : "text-slate-400"}`}>
            {flipped ? "Back — QR aur Terms" : "Front"} · Card par click karke bhi flip kar sakte ho
          </p>
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className={`text-sm font-semibold underline underline-offset-4 ${dark ? "text-slate-300" : "text-slate-600"}`}
          >
            {flipped ? "Front dekho" : "Back dekho"}
          </button>
        </div>
      </div>
    </div>
  );
}

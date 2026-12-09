/**
 * Shared shell for every per-job dashboard: accent CSS vars, greeting
 * hero + CTAs, animated gradient stage with bottom-left tag, 4-KPI row
 * (count-up ~850ms), 2-column widget grid. Role change recolours
 * everything via --job-accent / --job-accent2; fade-swap + staggered
 * rise on mount / job change. Respects the portal dark/light theme.
 */
import { ChevronRight } from "lucide-react";
import { useApp } from "../../store/AppContext.jsx";
import { CountUp } from "../ui.jsx";

export function Kpi({ label, value, sub, suffix = "", dark, delay = 0 }) {
  const isNumber = typeof value === "number";
  return (
    <div className="glass rounded-3xl p-4 sm:p-5 anim-rise" style={{ "--d": `${delay}ms` }}>
      <div className={`text-2xl sm:text-3xl font-extrabold ${dark ? "text-white" : "text-slate-900"}`}>
        {isNumber ? <CountUp value={value} suffix={suffix} duration={850} /> : (value ?? "—")}
      </div>
      <div className={`text-[11px] font-bold uppercase tracking-wider mt-1 ${dark ? "text-slate-400" : "text-slate-500"}`}>{label}</div>
      {sub && <div className={`text-[11px] mt-1 ${dark ? "text-slate-500" : "text-slate-400"}`}>{sub}</div>}
    </div>
  );
}

export default function JobShell({ cfg, kpis, stage, tag, children, setView, jobKey }) {
  const { currentUser, theme, can } = useApp();
  const dark = theme.mode === "dark";
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = (currentUser?.name || "there").split(" ")[0];

  return (
    <div
      key={jobKey}
      className="job-fade-swap relative"
      style={{ "--job-accent": cfg.c, "--job-accent2": cfg.c2 }}
    >
      {/* ---------- greeting hero ---------- */}
      <div className="relative overflow-hidden rounded-3xl mb-5">
        <div
          className="absolute -right-10 -top-16 w-72 h-72 rounded-full blur-[90px] pointer-events-none anim-drift-a"
          style={{ background: `${cfg.c}38` }}
          aria-hidden="true"
        />
        <div
          className="absolute -left-8 bottom-0 w-56 h-56 rounded-full blur-[80px] pointer-events-none anim-drift-b"
          style={{ background: `${cfg.c2}30` }}
          aria-hidden="true"
        />
        <div className="glass rounded-3xl p-6 sm:p-8 relative">
          <div className="anim-rise" style={{ "--d": "0ms" }}>
            <div className={`text-xs font-bold uppercase tracking-[.2em] ${dark ? "text-slate-400" : "text-slate-500"}`}>
              {greet}, {firstName} — {cfg.label}
            </div>
            <h2 className={`text-3xl sm:text-4xl font-extrabold tracking-tight mt-2 ${dark ? "text-white" : "text-slate-900"}`}>
              {cfg.greeting}
            </h2>
            <p className={`text-sm mt-2 ${dark ? "text-slate-400" : "text-slate-500"}`}>
              {currentUser?.title || cfg.title} · {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
            </p>
          </div>

          {/* job nav — pills that jump to the closest real portal view */}
          <div className="anim-rise flex items-center gap-2 mt-4 flex-wrap" style={{ "--d": "80ms" }}>
            {cfg.nav.map((n, i) => (
              <button
                key={n.label}
                onClick={() => n.view && setView(n.view)}
                className={`text-[11px] font-bold px-3 py-1.5 rounded-xl transition hover:opacity-80 ${
                  i === 0 ? "text-white" : dark ? "bg-white/5 text-slate-300" : "bg-slate-100 text-slate-600"
                }`}
                style={i === 0 ? { background: `linear-gradient(135deg, ${cfg.c}, ${cfg.c2})` } : undefined}
              >
                {n.label}
              </button>
            ))}
          </div>

          <div className="anim-rise mt-5 flex items-center gap-3 flex-wrap" style={{ "--d": "160ms" }}>
            {cfg.ctas.map((cta) => {
              const blocked = cta.perm && !can(cta.perm);
              return (
                <button
                  key={cta.label}
                  disabled={blocked}
                  title={blocked ? "Needs staff-management access" : cta.label}
                  onClick={() => cta.view && setView(cta.view)}
                  className={`btn-shutter btn-shine flex items-center gap-1.5 text-sm font-bold px-5 py-3 rounded-2xl transition hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed ${
                    cta === cfg.ctas[0] ? "text-white" : dark ? "border border-white/15 text-slate-100" : "border border-slate-200 text-slate-700 bg-white"
                  }`}
                  style={cta === cfg.ctas[0] ? { background: `linear-gradient(135deg, ${cfg.c}, ${cfg.c2})` } : undefined}
                >
                  {cta.label} <ChevronRight size={15} />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ---------- animated stage ---------- */}
      <div
        className="relative overflow-hidden rounded-3xl mb-5 h-40 sm:h-48"
        style={{ background: `linear-gradient(120deg, ${cfg.c}26, ${cfg.c2}1f 55%, transparent)` }}
      >
        <div className="absolute inset-0">{stage}</div>
        <div
          className={`absolute left-4 bottom-3 text-[11px] font-mono font-bold px-3 py-1.5 rounded-xl backdrop-blur ${
            dark ? "bg-black/40 text-white" : "bg-white/70 text-slate-800"
          }`}
        >
          <span className="inline-block w-2 h-2 rounded-full mr-2 anim-rec-dot" style={{ background: cfg.c }} />
          {tag}
        </div>
        <div
          className={`absolute right-4 top-3 text-[11px] font-mono px-3 py-1.5 rounded-xl backdrop-blur ${
            dark ? "bg-black/40 text-slate-300" : "bg-white/70 text-slate-600"
          }`}
        >
          {cfg.label}
        </div>
      </div>

      {/* ---------- KPI row ---------- */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {kpis.map((k, i) => (
          <Kpi key={k.label} {...k} dark={dark} delay={i * 70} />
        ))}
      </div>

      {/* ---------- widget grid ---------- */}
      <div className="grid md:grid-cols-2 gap-4">{children}</div>
    </div>
  );
}

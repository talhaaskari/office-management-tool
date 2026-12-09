/**
 * Shared helpers for the per-job dashboards.
 * Everything here reads REAL AppContext data; anything with no backing
 * table renders an honest empty state — never invented numbers.
 */
import { useEffect, useMemo, useState } from "react";
import { Copy, Check } from "lucide-react";
import { useApp } from "../../store/AppContext.jsx";
import { CountUp } from "../ui.jsx";
import { userStats } from "../../lib/gamification.js";
import { isOverdue } from "../../lib/dates.js";

export { isOverdue };

/* ---------- context, tolerant of the projects tables not existing yet ---------- */
export function useJobCtx() {
  const app = useApp();
  const currentUser = app.currentUser;
  const tasks = app.tasks || [];
  const users = app.users || [];
  const myTasks = useMemo(
    () => tasks.filter((t) => t.assigneeId === currentUser?.id),
    [tasks, currentUser]
  );
  const myOpen = useMemo(() => myTasks.filter((t) => t.status !== "done"), [myTasks]);
  const myDone = useMemo(() => myTasks.filter((t) => t.status === "done"), [myTasks]);
  const stats = useMemo(
    () => userStats({ userId: currentUser?.id, xpEvents: app.xpEvents || [], tasks, reports: app.reports || [] }),
    [app.xpEvents, app.reports, tasks, currentUser]
  );
  return {
    ...app,
    dark: app.theme?.mode === "dark",
    tasks,
    users,
    myTasks,
    myOpen,
    myDone,
    stats,
    announcements: app.announcements || [],
    reports: app.reports || [],
    leaveRequests: app.leaveRequests || [],
    pendingApprovals: app.pendingApprovals || [],
    xpEvents: app.xpEvents || [],
    suggestions: app.suggestions || [],
    // Projects layer (built by a teammate in parallel) — tolerate absence.
    projects: app.projects || [],
    projectMembers: app.projectMembers || [],
    membersByProject: app.membersByProject || {},
    myProjects: app.myProjects || null,
    selectedProjectId: app.selectedProjectId ?? null,
    setSelectedProjectId: app.setSelectedProjectId || null,
  };
}

export const userById = (users, id) => users.find((u) => u.id === id);
export const initials = (name) =>
  String(name || "?").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
export const fmtDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};
export const fmtDateTime = (ms) => {
  if (!ms) return "";
  const d = new Date(ms);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " · " +
    d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
};
export const toISODate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const startOfWeek = (date = new Date()) => {
  const d = new Date(date);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  d.setHours(0, 0, 0, 0);
  return d;
};
export const doneThisWeek = (list) => {
  const monday = startOfWeek();
  return list.filter((t) => t.status === "done").length; // no completed-at in data; see note in callers
};
export const doneInLast7Days = (list, xpEvents, userId) => {
  // Best real proxy for "done this week": task_done XP events in last 7d.
  const cutoff = Date.now() - 7 * 24 * 3600 * 1000;
  const ids = new Set(
    (xpEvents || []).filter((e) => e.kind === "task_done" && e.at >= cutoff && (!userId || e.userId === userId)).map((e) => e.refId)
  );
  return list.filter((t) => ids.has(t.id)).length;
};

/** Tasks completed per weekday (Mon–Sun) from task_done XP events. */
export function tasksPerWeekday(xpEvents, tasks, userId) {
  const monday = startOfWeek();
  const counts = [0, 0, 0, 0, 0, 0, 0];
  const taskIds = new Set(tasks.map((t) => t.id));
  (xpEvents || []).forEach((e) => {
    if (e.kind !== "task_done" || !e.at || !taskIds.has(e.refId)) return;
    if (userId && e.userId !== userId) return;
    const d = new Date(e.at);
    const idx = Math.floor((d - monday) / (24 * 3600 * 1000));
    if (idx >= 0 && idx < 7) counts[idx]++;
  });
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label, i) => ({ label, value: counts[i] }));
}

/** Distinct project names among open tasks (tasks.project is a string). */
export function distinctOpenProjects(tasks) {
  return [...new Set(tasks.filter((t) => t.status !== "done" && t.project).map((t) => t.project))];
}

/* ---------- shared bits ---------- */
export function Widget({ title, icon: Icon, children, span, dark, delay = 0, action }) {
  return (
    <section
      className={`glass rounded-3xl p-5 anim-rise ${span ? "md:col-span-2" : ""}`}
      style={{ "--d": `${delay}ms` }}
    >
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          {Icon && <Icon size={16} style={{ color: "var(--job-accent)" }} />}
          <h3 className={`font-bold text-sm ${dark ? "text-white" : "text-slate-900"}`}>{title}</h3>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Empty({ text, dark }) {
  return (
    <p className={`text-sm py-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>{text}</p>
  );
}

/** Vertical bar chart (Mon–Sun etc.). Values are real counts. */
export function MiniBars({ values, dark, color }) {
  const max = Math.max(1, ...values.map((v) => v.value));
  const [heights, setHeights] = useState(values.map(() => 8));
  useEffect(() => {
    const raf = requestAnimationFrame(() =>
      setHeights(values.map((v) => Math.max(8, Math.round((v.value / max) * 72))))
    );
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values.map((v) => v.value).join(",")]);
  return (
    <div className="flex items-end justify-around gap-2 pt-2">
      {values.map((v, i) => (
        <div key={v.label} className="flex flex-col items-center gap-1.5 flex-1">
          <span className={`text-xs font-extrabold ${dark ? "text-white" : "text-slate-900"}`}>
            <CountUp value={v.value} duration={850} />
          </span>
          <div
            className="w-full max-w-[34px] rounded-t-lg transition-[height] duration-700"
            style={{ height: heights[i], background: color || "var(--job-accent)" }}
          />
          <span className={`text-[10px] font-bold uppercase tracking-wide ${dark ? "text-slate-500" : "text-slate-400"}`}>{v.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Horizontal progress bars: [{label, value, max, sub}] */
export function BarList({ rows, dark }) {
  if (!rows.length) return <Empty dark={dark} text="Nothing here yet." />;
  return (
    <div className="space-y-3">
      {rows.map((r) => {
        const pct = r.max ? Math.round((Math.min(r.value, r.max) / r.max) * 100) : 0;
        return (
          <div key={r.label}>
            <div className="flex justify-between text-xs mb-1.5">
              <span className={`font-semibold ${dark ? "text-slate-200" : "text-slate-700"}`}>{r.label}</span>
              <span className={`font-mono ${dark ? "text-slate-400" : "text-slate-500"}`}>
                {r.sub ?? `${r.value}${r.max ? ` / ${r.max}` : ""}`}
              </span>
            </div>
            <div className={`h-2.5 rounded-full overflow-hidden ${dark ? "bg-white/10" : "bg-slate-200"}`}>
              <div
                className="h-full rounded-full job-bar-fill"
                style={{ "--job-w": `${pct}%`, background: `linear-gradient(90deg, var(--job-accent), var(--job-accent2))` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function TaskRows({ tasks, users, dark, emptyText, showAssignee = true }) {
  if (!tasks.length) return <Empty dark={dark} text={emptyText || "No tasks here yet."} />;
  return (
    <ul className="space-y-2">
      {tasks.slice(0, 6).map((t) => {
        const assignee = showAssignee ? userById(users, t.assigneeId) : null;
        return (
          <li
            key={t.id}
            className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 border ${
              dark ? "border-white/5 bg-white/[0.03]" : "border-slate-100 bg-slate-50"
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ background: t.status === "done" ? "#10b981" : t.status === "in-progress" ? "#f59e0b" : "var(--job-accent)" }}
            />
            <div className="min-w-0 flex-1">
              <div className={`text-sm font-semibold truncate ${dark ? "text-white" : "text-slate-900"}`}>{t.title}</div>
              <div className={`text-[11px] ${dark ? "text-slate-500" : "text-slate-400"}`}>
                {[t.project, t.code, assignee?.name, t.dueDate ? `due ${fmtDate(t.dueDate)}` : null].filter(Boolean).join(" · ")}
              </div>
            </div>
            <span className={`text-[11px] font-mono shrink-0 ${dark ? "text-slate-400" : "text-slate-500"}`}>{t.progress ?? 0}%</span>
          </li>
        );
      })}
    </ul>
  );
}

export function AvatarStack({ members, dark, max = 5 }) {
  if (!members?.length) return null;
  const shown = members.slice(0, max);
  return (
    <div className="flex -space-x-2">
      {shown.map((m, i) => (
        <span
          key={m.id || i}
          title={m.name}
          className="w-7 h-7 rounded-full text-[10px] font-bold text-white flex items-center justify-center ring-2 ring-white dark:ring-slate-900"
          style={{ background: `linear-gradient(135deg, var(--job-accent), var(--job-accent2))` }}
        >
          {initials(m.name)}
        </span>
      ))}
      {members.length > max && (
        <span className={`w-7 h-7 rounded-full text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-900 ${dark ? "bg-white/10 text-slate-200" : "bg-slate-200 text-slate-600"}`}>
          +{members.length - max}
        </span>
      )}
    </div>
  );
}

/** Brand palette swatches, tap-to-copy hex (real brand colours from the job). */
export function Palette({ colors, dark }) {
  const [copied, setCopied] = useState(null);
  const copy = async (hex) => {
    try { await navigator.clipboard.writeText(hex); } catch {}
    setCopied(hex);
    setTimeout(() => setCopied(null), 1200);
  };
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {colors.map((hex) => (
        <button
          key={hex}
          onClick={() => copy(hex)}
          title={`Copy ${hex}`}
          className="group relative w-12 h-12 rounded-2xl flex items-center justify-center text-white transition hover:scale-105"
          style={{ background: hex }}
        >
          {copied === hex ? <Check size={15} /> : <Copy size={13} className="opacity-0 group-hover:opacity-100 transition" />}
          <span className="sr-only">{hex}</span>
        </button>
      ))}
      <span className={`text-[11px] font-mono ml-1 ${dark ? "text-slate-500" : "text-slate-400"}`}>
        {copied ? `${copied} copied` : "tap a swatch to copy its hex"}
      </span>
    </div>
  );
}

/** Terminal-style panel with blinking caret. Lines are real strings. */
export function Terminal({ title, lines, dark }) {
  return (
    <div className={`rounded-2xl overflow-hidden border ${dark ? "border-white/10 bg-black/40" : "border-slate-200 bg-slate-900"}`}>
      <div className={`flex items-center gap-2 px-3 py-2 text-[11px] font-mono ${dark ? "bg-white/5 text-slate-400" : "bg-slate-800 text-slate-300"}`}>
        <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
        <span className="ml-2 truncate">{title}</span>
      </div>
      <div className="px-4 py-3 font-mono text-[12px] leading-6 text-emerald-300 min-h-[96px]">
        {lines.length === 0 && <div className="text-slate-500">No activity yet.</div>}
        {lines.map((l, i) => (
          <div key={i} className="truncate">
            <span className="text-slate-500">$ </span>{l}
          </div>
        ))}
        <span className="job-caret">▌</span>
      </div>
    </div>
  );
}

import { Bot, Activity, Workflow, BarChart3, AlertTriangle } from "lucide-react";
import JobShell from "./JobDashboard.jsx";
import { JOB_CONFIG } from "../../config/jobs.js";
import { useJobCtx, Widget, Empty, MiniBars, BarList, Terminal, fmtDateTime, isOverdue, tasksPerWeekday } from "./shared.jsx";

export function AiAgentStage() {
  return (
    <div className="absolute inset-0" aria-hidden="true">
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 800 200" preserveAspectRatio="none">
        <path d="M60,140 C220,40 340,170 480,70 S700,50 760,110" fill="none" stroke="var(--job-accent)" strokeWidth="1.5" strokeDasharray="6 6" className="job-dash" opacity="0.6" />
        <path d="M60,60 C240,150 420,30 560,130 S720,160 760,90" fill="none" stroke="var(--job-accent2)" strokeWidth="1.5" strokeDasharray="6 6" className="job-dash" opacity="0.6" />
        <circle r="5" fill="var(--job-accent2)"><animateMotion dur="7s" repeatCount="indefinite" path="M60,140 C220,40 340,170 480,70 S700,50 760,110" /></circle>
        <circle r="4" fill="var(--job-accent)"><animateMotion dur="9s" repeatCount="indefinite" path="M60,60 C240,150 420,30 560,130 S720,160 760,90" /></circle>
      </svg>
      {[[60, 140], [300, 100], [480, 70], [760, 110], [60, 60], [560, 130]].map(([x, y], i) => (
        <span key={i} className="job-node" style={{ left: `${(x / 800) * 100}%`, top: `${(y / 200) * 100}%`, animationDelay: `${i * 0.4}s` }} />
      ))}
    </div>
  );
}

export default function AiAgentDashboard({ setView }) {
  const ctx = useJobCtx();
  const { dark, tasks, announcements, reports, xpEvents } = ctx;
  const cfg = JOB_CONFIG["ai agent"];
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayMs = todayStart.getTime();
  const runsToday = (xpEvents || []).filter((e) => e.at >= todayMs).length;
  const overdue = tasks.filter(isOverdue);
  const open = tasks.filter((t) => t.status !== "done");
  const done = tasks.filter((t) => t.status === "done");
  const kpis = [
    { label: "Runs Today", value: runsToday, sub: "XP events logged today (real activity)" },
    { label: "Active Workflows", value: "—", sub: "no workflow engine connected" },
    { label: "Time Saved", value: "—", sub: "no time tracking connected" },
    { label: "Alerts", value: overdue.length, sub: "overdue tasks" },
  ];
  const activity = [
    ...announcements.slice(0, 3).map((a) => `[announcement] ${a.title}`),
    ...reports.slice(0, 3).map((r) => `[report ${r.date}] ${String(r.work || "").slice(0, 60)}`),
    ...tasks.slice(0, 3).map((t) => `[task ${t.code || ""}] ${t.title} — ${t.status}`),
  ];
  return (
    <JobShell cfg={cfg} kpis={kpis} stage={<AiAgentStage />} tag={cfg.tag} setView={setView} jobKey="ai-agent">
      <Widget title="Live Activity Log" icon={Activity} dark={dark} delay={0} span>
        <Terminal title="agent — live activity" dark={dark} lines={activity} />
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          Bound to real announcements, daily reports and tasks — no simulated runs.
        </p>
      </Widget>

      <Widget title="Workflows" icon={Workflow} dark={dark} delay={70}>
        <Empty dark={dark} text="No workflows are registered in the portal yet. When the automation layer lands, its workflows will list here." />
        <p className={`text-[11px] ${dark ? "text-slate-500" : "text-slate-400"}`}>
          {open.length} open tasks · {done.length} done · {announcements.length} announcements on record.
        </p>
      </Widget>

      <Widget title="Runs Per Day" icon={BarChart3} dark={dark} delay={140}>
        <MiniBars values={tasksPerWeekday(xpEvents, tasks, null)} dark={dark} />
        <p className={`text-[11px] mt-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>Task completions per day, from the real XP ledger.</p>
      </Widget>

      <Widget title="Success Rate" icon={Bot} dark={dark} delay={210}>
        <BarList dark={dark} rows={[
          { label: "Tasks done", value: done.length, max: Math.max(1, tasks.length) },
          { label: "In progress", value: tasks.filter((t) => t.status === "in-progress").length, max: Math.max(1, tasks.length) },
          { label: "To do", value: tasks.filter((t) => t.status === "todo").length, max: Math.max(1, tasks.length) },
        ]} />
      </Widget>

      <Widget title="Alerts" icon={AlertTriangle} dark={dark} delay={280}>
        {overdue.length === 0 ? (
          <Empty dark={dark} text="No alerts — nothing is overdue." />
        ) : (
          <ul className="space-y-2">
            {overdue.slice(0, 5).map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 text-sm">
                <span className={`font-semibold truncate ${dark ? "text-white" : "text-slate-900"}`}>{t.title}</span>
                <span className="text-xs font-mono text-rose-500 font-bold shrink-0">overdue</span>
              </li>
            ))}
          </ul>
        )}
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          Latest announcement: {announcements[0] ? `${announcements[0].title} — ${fmtDateTime(announcements[0].at)}` : "none yet."}
        </p>
      </Widget>
    </JobShell>
  );
}

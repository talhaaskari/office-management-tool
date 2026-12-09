import { Heart, CalendarDays, TrendingUp, Inbox, BarChart3 } from "lucide-react";
import JobShell from "./JobDashboard.jsx";
import { JOB_CONFIG } from "../../config/jobs.js";
import { useJobCtx, Widget, Empty, MiniBars, BarList, TaskRows, tasksPerWeekday, toISODate, fmtDate } from "./shared.jsx";

export function SmmStage() {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {[18, 38, 58, 76, 90].map((left, i) => (
        <span key={left} className="job-heart" style={{ left: `${left}%`, animationDelay: `${i * 0.9}s` }}>♥</span>
      ))}
      <div className="job-followers-chip">
        <span className="w-6 h-6 rounded-full bg-white/25 flex items-center justify-center text-[10px] font-bold">+</span>
        New followers · live
      </div>
    </div>
  );
}

export default function SmmDashboard({ setView }) {
  const ctx = useJobCtx();
  const { dark, tasks, myTasks, myOpen, xpEvents, announcements, readMap, currentUser, users } = ctx;
  const cfg = JOB_CONFIG["social media manager"];
  const in7 = new Date();
  in7.setDate(in7.getDate() + 7);
  const dueWeek = myTasks.filter((t) => t.status !== "done" && t.dueDate && t.dueDate <= toISODate(in7));
  const readIds = new Set(readMap?.[currentUser?.id] || []);
  const unread = announcements.filter((a) => !readIds.has(a.id)).length;
  const kpis = [
    { label: "Scheduled Posts", value: dueWeek.length, sub: "my tasks due in the next 7 days" },
    { label: "Reach This Week", value: "—", sub: "no analytics connected" },
    { label: "New Followers", value: "—", sub: "no social account connected" },
    { label: "Unread DMs", value: unread, sub: "unread announcements (no inbox yet)" },
  ];
  const byProject = {};
  tasks.filter((t) => t.status !== "done" && t.project).forEach((t) => {
    byProject[t.project] = (byProject[t.project] || 0) + 1;
  });
  return (
    <JobShell cfg={cfg} kpis={kpis} stage={<SmmStage />} tag={cfg.tag} setView={setView} jobKey="smm">
      <Widget title="Engagement — this week" icon={BarChart3} dark={dark} delay={0}>
        <MiniBars values={tasksPerWeekday(xpEvents, tasks, null)} dark={dark} />
        <p className={`text-[11px] mt-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          Studio completions per day — real engagement metrics need a connected social account.
        </p>
      </Widget>

      <Widget title="Scheduled Posts" icon={CalendarDays} dark={dark} delay={70}
        action={<button onClick={() => setView("schedule")} className="text-xs font-bold" style={{ color: "var(--job-accent)" }}>My Schedule →</button>}>
        {dueWeek.length === 0 ? (
          <Empty dark={dark} text="Nothing scheduled for the next 7 days." />
        ) : (
          <ul className="space-y-2">
            {dueWeek.slice(0, 5).map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 text-sm">
                <span className={`font-semibold truncate ${dark ? "text-white" : "text-slate-900"}`}>{t.title}</span>
                <span className={`text-xs font-mono shrink-0 ${dark ? "text-slate-400" : "text-slate-500"}`}>{fmtDate(t.dueDate)}</span>
              </li>
            ))}
          </ul>
        )}
      </Widget>

      <Widget title="Platform Growth" icon={TrendingUp} dark={dark} delay={140}>
        {Object.keys(byProject).length === 0 ? (
          <Empty dark={dark} text="No platform data connected — growth bars will appear once social accounts are linked." />
        ) : (
          <BarList dark={dark} rows={Object.entries(byProject).slice(0, 5).map(([label, value]) => ({
            label, value, max: Math.max(1, ...Object.values(byProject)),
          }))} />
        )}
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>Open tasks per project (real workload, not follower counts).</p>
      </Widget>

      <Widget title="Inbox Highlights" icon={Inbox} dark={dark} delay={210}>
        {announcements.length === 0 ? (
          <Empty dark={dark} text="No announcements yet." />
        ) : (
          <ul className="space-y-2">
            {announcements.slice(0, 4).map((a) => (
              <li key={a.id} className={`text-sm rounded-2xl px-3 py-2.5 border ${dark ? "border-white/5 bg-white/[0.03]" : "border-slate-100 bg-slate-50"}`}>
                <span className={`font-semibold ${dark ? "text-white" : "text-slate-900"}`}>{a.title}</span>
                <span className={`block text-xs mt-0.5 ${dark ? "text-slate-500" : "text-slate-400"}`}>{a.body?.slice(0, 100)}{a.body?.length > 100 ? "…" : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </Widget>

      <Widget title="My Queue" icon={Heart} dark={dark} delay={280}>
        <TaskRows tasks={myOpen} users={users} dark={dark} emptyText="Queue clear — nothing assigned to you." showAssignee={false} />
      </Widget>
    </JobShell>
  );
}

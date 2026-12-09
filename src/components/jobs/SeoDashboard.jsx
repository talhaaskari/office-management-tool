import { Search, TrendingUp, Activity, FileSearch, ClipboardList, BarChart3 } from "lucide-react";
import JobShell from "./JobDashboard.jsx";
import { JOB_CONFIG } from "../../config/jobs.js";
import { useJobCtx, Widget, Empty, TaskRows } from "./shared.jsx";

const RANK_BARS = [
  { rank: "#8", height: 38 },
  { rank: "#5", height: 62 },
  { rank: "#3", height: 88 },
  { rank: "#2", height: 112 },
  { rank: "#1", height: 140 },
];

/** Rising rank bars with an ascending arrow and a sliding search pill. */
export function SeoStage() {
  return (
    <div className="absolute inset-0" aria-hidden="true">
      <span className="job-search-pill absolute left-[6%] top-3 flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-full bg-white/80 text-slate-700 shadow">
        <Search size={12} /> podcast studio pakistan
      </span>
      <svg
        className="absolute right-[8%] top-[10%] w-28 h-20 sm:w-36 sm:h-24"
        viewBox="0 0 140 90"
        fill="none"
        aria-hidden="true"
      >
        <path
          className="job-rank-arrow"
          d="M8 82 L48 58 L82 38 L128 10"
          stroke="#fff"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="220"
        />
        <path d="M128 10 l-14 2 M128 10 l-3 13" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <div className="absolute left-1/2 -translate-x-1/2 bottom-0 flex items-end gap-2 sm:gap-3">
        {RANK_BARS.map((b, i) => (
          <div key={b.rank} className="flex flex-col items-center gap-1">
            <span className="job-rank-bar-label text-[11px] font-extrabold text-white drop-shadow">{b.rank}</span>
            <div
              className="job-rank-bar w-7 sm:w-9 rounded-t-lg bg-white/85 shadow"
              style={{ height: b.height, animationDelay: `${i * 0.28}s` }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SeoDashboard({ setView }) {
  const ctx = useJobCtx();
  const { dark, myTasks, myOpen, stats, users } = ctx;
  const cfg = JOB_CONFIG.seo;
  const kpis = [
    { label: "Organic Traffic", value: "—", sub: "no SEO tool connected" },
    { label: "Keywords Top 10", value: "—", sub: "no keyword tracker connected" },
    { label: "Avg. Position", value: "—", sub: "no rank tracker connected" },
    { label: "Backlinks", value: "—", sub: "no backlink tool connected" },
  ];
  return (
    <JobShell cfg={cfg} kpis={kpis} stage={<SeoStage />} tag={cfg.tag} setView={setView} jobKey="seo">
      <Widget title="My SEO Tasks" icon={ClipboardList} dark={dark} delay={0} span
        action={<button onClick={() => setView("tasks")} className="text-xs font-bold" style={{ color: "var(--job-accent)" }}>Task Board →</button>}>
        <TaskRows tasks={myOpen} users={users} dark={dark} emptyText="No SEO tasks assigned to you yet." showAssignee={false} />
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          {stats.done} task{stats.done === 1 ? "" : "s"} done · {stats.xp} XP · {stats.level.name} (Level {stats.level.level}) — your real progress, from the portal ledger.
        </p>
      </Widget>

      <Widget title="Keyword Rankings" icon={Search} dark={dark} delay={70}>
        <Empty dark={dark} text="No keyword data — no rank tracker is connected to the portal." />
      </Widget>

      <Widget title="Organic Traffic" icon={TrendingUp} dark={dark} delay={140}>
        <Empty dark={dark} text="No traffic data — no analytics tool is connected to the portal." />
      </Widget>

      <Widget title="SEO Health" icon={Activity} dark={dark} delay={210}>
        <Empty dark={dark} text="No SEO health score — no audit tool is connected to the portal." />
      </Widget>

      <Widget title="Content Audit" icon={FileSearch} dark={dark} delay={280}>
        <Empty dark={dark} text="No content audit yet — no audit tool is connected to the portal." />
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          <BarChart3 size={11} className="inline mr-1" />
          Your assigned tasks above are the real work queue until a tracker is connected.
        </p>
      </Widget>
    </JobShell>
  );
}

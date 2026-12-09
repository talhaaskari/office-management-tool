import { PenTool, Palette, BarChart3, TrendingUp } from "lucide-react";
import JobShell from "./JobDashboard.jsx";
import { JOB_CONFIG } from "../../config/jobs.js";
import { useJobCtx, Widget, Empty, MiniBars, BarList, TaskRows, Palette as PaletteSwatches, tasksPerWeekday, doneInLast7Days } from "./shared.jsx";

export function GraphicStage() {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="job-blob" />
      <div className="job-spin-square" />
      <div className="job-float-triangle" />
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 800 200" preserveAspectRatio="none">
        <path d="M40,150 C200,40 320,180 470,80 S700,60 780,120" fill="none" stroke="var(--job-accent2)" strokeWidth="2" strokeDasharray="10 8" className="job-dash" opacity="0.8" />
      </svg>
    </div>
  );
}

export default function GraphicDashboard({ setView }) {
  const ctx = useJobCtx();
  const { dark, myTasks, myOpen, xpEvents, users, currentUser } = ctx;
  const cfg = JOB_CONFIG["graphic designer"];
  const inProgress = myTasks.filter((t) => t.status === "in-progress");
  const doneWeek = doneInLast7Days(myTasks, xpEvents, currentUser?.id);
  const kpis = [
    { label: "Designs In Progress", value: inProgress.length, sub: "my tasks in progress" },
    { label: "Awaiting Review", value: "—", sub: "no review queue in the portal" },
    { label: "Done This Week", value: doneWeek, sub: "finished in the last 7 days" },
    { label: "Templates", value: "—", sub: "no template library connected" },
  ];
  return (
    <JobShell cfg={cfg} kpis={kpis} stage={<GraphicStage />} tag={cfg.tag} setView={setView} jobKey="graphic-designer">
      <Widget title="Today's Briefs" icon={PenTool} dark={dark} delay={0}
        action={<button onClick={() => setView("tasks")} className="text-xs font-bold" style={{ color: "var(--job-accent)" }}>Task Board →</button>}>
        <TaskRows tasks={myOpen} users={users} dark={dark} emptyText="No briefs assigned to you right now." showAssignee={false} />
      </Widget>

      <Widget title="Palette" icon={Palette} dark={dark} delay={70}>
        <PaletteSwatches colors={[cfg.c, cfg.c2, "#fbbf24", "#f472b6", "#111827"]} dark={dark} />
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>Tap a swatch to copy its hex.</p>
      </Widget>

      <Widget title="Designs Delivered — this week" icon={BarChart3} dark={dark} delay={140}>
        <MiniBars values={tasksPerWeekday(xpEvents, myTasks, currentUser?.id)} dark={dark} />
        <p className={`text-[11px] mt-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>Your finished tasks per day.</p>
      </Widget>

      <Widget title="Skill Growth" icon={TrendingUp} dark={dark} delay={210}>
        <BarList dark={dark} rows={[
          { label: "Tasks completed", value: myTasks.filter((t) => t.status === "done").length, max: Math.max(1, myTasks.length), sub: `${myTasks.filter((t) => t.status === "done").length} of ${myTasks.length}` },
          { label: "XP level progress", value: Math.round(ctx.stats.level.progress * 100), max: 100, sub: `${ctx.stats.level.name} · ${ctx.stats.xp} XP` },
          { label: "Reports filed", value: ctx.stats.reportCount, max: Math.max(5, ctx.stats.reportCount), sub: `${ctx.stats.reportCount} daily reports` },
        ]} />
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          Growth is measured from your real completions and XP — no self-assessed skill scores.
        </p>
      </Widget>
    </JobShell>
  );
}

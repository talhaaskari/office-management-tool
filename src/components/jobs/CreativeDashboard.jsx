import { Megaphone, Palette, Rocket, BarChart3 } from "lucide-react";
import JobShell from "./JobDashboard.jsx";
import { JOB_CONFIG } from "../../config/jobs.js";
import {
  useJobCtx, Widget, Empty, MiniBars, BarList, Palette as PaletteSwatches,
  TaskRows, distinctOpenProjects, tasksPerWeekday, doneInLast7Days,
} from "./shared.jsx";

export function CreativeStage() {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="job-wheel" />
      <div className="job-float-shape job-square" style={{ left: "58%", top: "18%" }} />
      <div className="job-float-shape job-circle" style={{ left: "74%", top: "55%" }} />
      <div className="job-float-shape job-square job-float-late" style={{ left: "86%", top: "22%" }} />
      <div className="job-float-shape job-circle job-float-late" style={{ left: "46%", top: "62%" }} />
    </div>
  );
}

export default function CreativeDashboard({ setView }) {
  const ctx = useJobCtx();
  const { dark, tasks, users, pendingApprovals, xpEvents } = ctx;
  const cfg = JOB_CONFIG["creative head"];
  const open = tasks.filter((t) => t.status !== "done");
  const campaigns = distinctOpenProjects(tasks);
  const awaitingReview = open.filter((t) => t.status === "in-progress");
  const doneWeek = doneInLast7Days(tasks, xpEvents, null);
  const kpis = [
    { label: "Active Campaigns", value: campaigns.length, sub: "projects with open tasks" },
    { label: "Pending Approvals", value: pendingApprovals.filter((r) => r.status === "pending").length, sub: "member approvals waiting" },
    { label: "Designs This Week", value: doneWeek, sub: "tasks finished in the last 7 days" },
    { label: "Brand Score", value: "—", sub: "no brand scoring connected" },
  ];
  return (
    <JobShell cfg={cfg} kpis={kpis} stage={<CreativeStage />} tag={cfg.tag} setView={setView} jobKey="creative-head">
      <Widget title="Approval Queue" icon={Megaphone} dark={dark} delay={0}
        action={<button onClick={() => setView("tasks")} className="text-xs font-bold" style={{ color: "var(--job-accent)" }}>Task Board →</button>}>
        <TaskRows tasks={awaitingReview} users={users} dark={dark} emptyText="Nothing in progress — the queue is clear." />
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          The portal has no separate design-review step yet, so in-progress tasks stand in for the queue.
        </p>
      </Widget>

      <Widget title="Brand Palette" icon={Palette} dark={dark} delay={70}>
        <PaletteSwatches colors={[cfg.c, cfg.c2, "#ffd166", "#2ec4b6", "#1f2430"]} dark={dark} />
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          Your job colours first — tap any swatch to copy its hex.
        </p>
      </Widget>

      <Widget title="Campaign Progress" icon={Rocket} dark={dark} delay={140}>
        {campaigns.length === 0 ? (
          <Empty dark={dark} text="No active campaigns — no open tasks with a project name." />
        ) : (
          <BarList dark={dark} rows={campaigns.slice(0, 5).map((name) => {
            const mine = tasks.filter((t) => t.project === name);
            const done = mine.filter((t) => t.status === "done").length;
            return { label: name, value: done, max: Math.max(1, mine.length) };
          })} />
        )}
      </Widget>

      <Widget title="Creative Output — this week" icon={BarChart3} dark={dark} delay={210}>
        <MiniBars values={tasksPerWeekday(xpEvents, tasks, null)} dark={dark} />
        <p className={`text-[11px] mt-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>Tasks finished per day, from real completions.</p>
      </Widget>
    </JobShell>
  );
}

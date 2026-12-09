import { GitPullRequest, Rocket, Bug, BarChart3, TerminalSquare } from "lucide-react";
import JobShell from "./JobDashboard.jsx";
import { JOB_CONFIG } from "../../config/jobs.js";
import { useJobCtx, Widget, Empty, MiniBars, BarList, TaskRows, Terminal, tasksPerWeekday, doneInLast7Days } from "./shared.jsx";

const CODE_LINES = [
  { indent: 0, text: "const portal = await deploy({", color: "#7dd3fc" },
  { indent: 1, text: "target: 'production',", color: "#a5b4fc" },
  { indent: 1, text: "url: 'peace-production-staff.vercel.app',", color: "#86efac" },
  { indent: 1, text: "checks: ['build', 'realtime', 'auth'],", color: "#fbbf24" },
  { indent: 0, text: "});", color: "#7dd3fc" },
  { indent: 0, text: "portal.status // 'live' ✓", color: "#34d399" },
];

export function DevStage() {
  return (
    <div className="absolute inset-0 flex items-center px-5 sm:px-8" aria-hidden="true">
      <div className="job-code-window">
        <div className="flex gap-1.5 mb-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
        </div>
        {CODE_LINES.map((l, i) => (
          <div key={i} className="job-code-line font-mono text-[11px] sm:text-xs leading-5" style={{ paddingLeft: l.indent * 16, color: l.color, animationDelay: `${i * 0.45}s` }}>
            {l.text}
          </div>
        ))}
        <span className="job-caret">▌</span>
      </div>
    </div>
  );
}

export default function DevDashboard({ setView }) {
  const ctx = useJobCtx();
  const { dark, tasks, myTasks, myOpen, xpEvents, users, currentUser } = ctx;
  const cfg = JOB_CONFIG.developer;
  const open = tasks.filter((t) => t.status !== "done");
  const highOpen = open.filter((t) => t.priority === "High");
  const deploysWeek = doneInLast7Days(tasks, xpEvents, null);
  const kpis = [
    { label: "Open PRs", value: "—", sub: "no git host connected" },
    { label: "Deploys This Week", value: "—", sub: "no deploy log connected" },
    { label: "Open Bugs", value: highOpen.length, sub: "high-priority open tasks" },
    { label: "Uptime", value: "—", sub: "no uptime monitor connected" },
  ];
  const terminalLines = [
    "deploy: peace-production-staff.vercel.app",
    `status: live · ${tasks.length} tasks · ${doneInLast7Days(tasks, xpEvents, null)} finished this week`,
    ...myOpen.slice(0, 2).map((t) => `open: ${t.code || ""} ${t.title} [${t.priority || "Medium"}]`),
  ];
  return (
    <JobShell cfg={cfg} kpis={kpis} stage={<DevStage />} tag={cfg.tag} setView={setView} jobKey="developer">
      <Widget title="Latest Deploy" icon={TerminalSquare} dark={dark} delay={0} span>
        <Terminal title="deploy — production" dark={dark} lines={terminalLines} />
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          The live portal URL is real; deploy counts come from the task ledger, not a CI feed (none is connected).
        </p>
      </Widget>

      <Widget title="Pull Requests" icon={GitPullRequest} dark={dark} delay={70}
        action={<button onClick={() => setView("tasks")} className="text-xs font-bold" style={{ color: "var(--job-accent)" }}>Task Board →</button>}>
        {myOpen.length === 0 ? (
          <Empty dark={dark} text="No open tasks assigned to you — nothing awaiting review." />
        ) : (
          <TaskRows tasks={myOpen} users={users} dark={dark} emptyText="Nothing open." showAssignee={false} />
        )}
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          No git host is connected, so your open tasks stand in for the PR queue.
        </p>
      </Widget>

      <Widget title="Commits — this week" icon={BarChart3} dark={dark} delay={140}>
        <MiniBars values={tasksPerWeekday(xpEvents, tasks, null)} dark={dark} />
        <p className={`text-[11px] mt-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>Task completions per day (real ledger).</p>
      </Widget>

      <Widget title="Sprint Progress" icon={Rocket} dark={dark} delay={210}>
        <BarList dark={dark} rows={[
          { label: "Done", value: tasks.filter((t) => t.status === "done").length, max: Math.max(1, tasks.length) },
          { label: "In progress", value: tasks.filter((t) => t.status === "in-progress").length, max: Math.max(1, tasks.length) },
          { label: "To do", value: tasks.filter((t) => t.status === "todo").length, max: Math.max(1, tasks.length) },
          { label: "High priority open", value: highOpen.length, max: Math.max(1, open.length) },
        ]} />
      </Widget>

      <Widget title="Open Bugs" icon={Bug} dark={dark} delay={280}>
        {highOpen.length === 0 ? (
          <Empty dark={dark} text="No high-priority open tasks — the bug list is clear." />
        ) : (
          <TaskRows tasks={highOpen} users={users} dark={dark} emptyText="No bugs." />
        )}
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          Bugs = high-priority open tasks; there is no separate bug tracker in the portal.
        </p>
      </Widget>
    </JobShell>
  );
}

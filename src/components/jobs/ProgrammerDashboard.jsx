import { Braces, TerminalSquare, Bug, BarChart3, Layers } from "lucide-react";
import JobShell from "./JobDashboard.jsx";
import { JOB_CONFIG } from "../../config/jobs.js";
import {
  useJobCtx, Widget, Empty, MiniBars, TaskRows, Terminal,
  tasksPerWeekday, doneInLast7Days,
} from "./shared.jsx";

const GLYPHS = ["{ }", "</>", "=>", ";", "( )", "&&", "fn()", "[ ]", "==", "++", "||", "!=", "{ }", "</>"];
const GLYPH_LEFT = [4, 11, 19, 27, 34, 42, 50, 58, 66, 73, 81, 89, 94, 61];

/** Code glyphs raining down the stage over a centred code chip. */
export function ProgrammerStage() {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {GLYPHS.map((g, i) => (
        <span
          key={i}
          className="job-codefall-glyph font-mono font-bold text-[13px] sm:text-base"
          style={{
            left: `${GLYPH_LEFT[i % GLYPH_LEFT.length]}%`,
            color: i % 3 === 0 ? "var(--job-accent2)" : "rgba(255,255,255,.75)",
            animationDuration: `${3.6 + ((i * 37) % 33) / 10}s`,
            animationDelay: `${-((i * 53) % 60) / 10}s`,
          }}
        >
          {g}
        </span>
      ))}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <span className="font-mono font-bold text-sm sm:text-lg px-4 py-2.5 rounded-2xl bg-black/55 text-emerald-300 backdrop-blur border border-white/10 shadow-lg">
          while(alive) &#123; code(); &#125;
        </span>
      </div>
    </div>
  );
}

export default function ProgrammerDashboard({ setView }) {
  const ctx = useJobCtx();
  const { dark, tasks, myTasks, myOpen, xpEvents, users } = ctx;
  const cfg = JOB_CONFIG.programmer;
  const open = tasks.filter((t) => t.status !== "done");
  const highOpen = open.filter((t) => t.priority === "High");
  const highTasks = tasks.filter((t) => t.priority === "High");
  // Honest proxy only: high-priority tasks closed in the last 7 days.
  const bugsFixedWeek = doneInLast7Days(highTasks, xpEvents, null);
  const kpis = [
    { label: "Lines This Week", value: "—", sub: "no code metrics connected" },
    { label: "Bugs Fixed", value: bugsFixedWeek, sub: "high-priority tasks closed this week" },
    { label: "Tests Passing", value: "—", sub: "no test runner connected" },
    { label: "Modules Done", value: "—", sub: "no module tracker connected" },
  ];
  const terminalLines = [
    "console: peace-production-staff.vercel.app",
    `tasks: ${tasks.length} total · ${open.length} open · ${tasks.length - open.length} done`,
    ...myOpen.slice(0, 2).map((t) => `open: ${t.code || ""} ${t.title} [${t.priority || "Medium"}]`),
  ];
  return (
    <JobShell cfg={cfg} kpis={kpis} stage={<ProgrammerStage />} tag={cfg.tag} setView={setView} jobKey="programmer">
      <Widget title="Live Console" icon={TerminalSquare} dark={dark} delay={0} span>
        <Terminal title="console — live" dark={dark} lines={terminalLines} />
        <pre className={`font-mono text-[12px] leading-6 mt-3 px-1 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          {"// daily loop — decoration only, no metrics here"}
          {"\nfunction ship(code) { return review(code); }"}
        </pre>
        <p className={`text-[11px] mt-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          The live portal URL and task counts are real; there is no code-metrics feed connected.
        </p>
      </Widget>

      <Widget title="Debug Queue" icon={Bug} dark={dark} delay={70}
        action={<button onClick={() => setView("tasks")} className="text-xs font-bold" style={{ color: "var(--job-accent)" }}>Task Board →</button>}>
        {highOpen.length === 0 ? (
          <Empty dark={dark} text="No high-priority open tasks — the debug queue is clear." />
        ) : (
          <TaskRows tasks={highOpen} users={users} dark={dark} emptyText="No bugs." />
        )}
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          Debug queue = high-priority open tasks. The portal stores no file names or line numbers, so none are shown.
        </p>
      </Widget>

      <Widget title="Tasks Finished Per Day" icon={BarChart3} dark={dark} delay={140}>
        <MiniBars values={tasksPerWeekday(xpEvents, tasks, null)} dark={dark} />
        <p className={`text-[11px] mt-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          Task completions per day (real ledger) — these are finished tasks, not bug counts.
        </p>
      </Widget>

      <Widget title="Module Progress" icon={Layers} dark={dark} delay={210}>
        <Empty dark={dark} text="No modules are tracked in the portal yet — module progress needs a tracker." />
      </Widget>

      <Widget title="My Code — open tasks" icon={Braces} dark={dark} delay={280}>
        {myOpen.length === 0 ? (
          <Empty dark={dark} text="No open tasks assigned to you — nothing in the editor queue." />
        ) : (
          <TaskRows tasks={myOpen} users={users} dark={dark} emptyText="Nothing open." showAssignee={false} />
        )}
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          {myTasks.length} task{myTasks.length === 1 ? "" : "s"} assigned to you in total.
        </p>
      </Widget>
    </JobShell>
  );
}

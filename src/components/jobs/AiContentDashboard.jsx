import { useEffect, useState } from "react";
import { Sparkles, TerminalSquare, BarChart3, Workflow } from "lucide-react";
import JobShell from "./JobDashboard.jsx";
import { JOB_CONFIG } from "../../config/jobs.js";
import { useJobCtx, Widget, Empty, MiniBars, BarList, TaskRows, Terminal, tasksPerWeekday, toISODate } from "./shared.jsx";

const PHRASES = [
  "Write a caption for today's shoot…",
  "Draft 3 hooks for the new campaign…",
  "Summarise this brief in one line…",
  "Turn this report into a post…",
];

export function AiContentStage() {
  const [i, setI] = useState(0);
  const [text, setText] = useState("");
  useEffect(() => {
    const phrase = PHRASES[i % PHRASES.length];
    let n = 0;
    const tick = setInterval(() => {
      n++;
      setText(phrase.slice(0, n));
      if (n >= phrase.length) {
        clearInterval(tick);
        setTimeout(() => setI((v) => v + 1), 1800);
      }
    }, 55);
    return () => clearInterval(tick);
  }, [i]);
  return (
    <div className="absolute inset-0 flex items-center px-6 sm:px-10" aria-hidden="true">
      <div className="job-prompt-card">
        <span className="text-slate-400 mr-2">✦</span>
        <span className="text-slate-100 font-mono text-xs sm:text-sm">{text}</span>
        <span className="job-caret">▌</span>
      </div>
      <span className="job-star" style={{ left: "12%", top: "18%" }}>✦</span>
      <span className="job-star job-star-2" style={{ left: "78%", top: "22%" }}>✦</span>
      <span className="job-star job-star-3" style={{ left: "55%", top: "68%" }}>✦</span>
      <span className="job-typing-dots"><i /><i /><i /></span>
    </div>
  );
}

export default function AiContentDashboard({ setView }) {
  const ctx = useJobCtx();
  const { dark, myTasks, myOpen, myDone, xpEvents, reports, users, currentUser } = ctx;
  const cfg = JOB_CONFIG["ai content creator"];
  const today = toISODate(new Date());
  const generatedToday = reports.filter((r) => r.userId === currentUser?.id && r.date === today).length;
  const kpis = [
    { label: "Generated Today", value: "—", sub: "no generation log connected" },
    { label: "In Queue", value: myOpen.length, sub: "my open tasks" },
    { label: "Approved", value: myDone.length, sub: "my finished tasks" },
    { label: "Credits Left", value: "—", sub: "no AI credits connected" },
  ];
  const terminalLines = [
    ...myTasks.slice(0, 3).map((t) => `task ${t.code || ""} — ${t.title} [${t.status} ${t.progress ?? 0}%]`),
    `reports today: ${generatedToday} · open tasks: ${myOpen.length}`,
  ];
  return (
    <JobShell cfg={cfg} kpis={kpis} stage={<AiContentStage />} tag={cfg.tag} setView={setView} jobKey="ai-content">
      <Widget title="Live Generation" icon={TerminalSquare} dark={dark} delay={0} span>
        <Terminal title="ai-studio — live" dark={dark} lines={terminalLines} />
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          No AI generation service is connected, so the terminal shows your real task activity instead of fake generations.
        </p>
      </Widget>

      <Widget title="Recent Generations" icon={Sparkles} dark={dark} delay={70}>
        {reports.filter((r) => r.userId === currentUser?.id).length === 0 ? (
          <Empty dark={dark} text="No daily reports filed yet — your finished work will show up here." />
        ) : (
          <ul className="space-y-2">
            {reports.filter((r) => r.userId === currentUser?.id).slice(0, 4).map((r) => (
              <li key={r.id} className={`text-sm rounded-2xl px-3 py-2.5 border ${dark ? "border-white/5 bg-white/[0.03]" : "border-slate-100 bg-slate-50"}`}>
                <span className={`font-semibold ${dark ? "text-white" : "text-slate-900"}`}>{r.work.slice(0, 90)}{r.work.length > 90 ? "…" : ""}</span>
                <span className={`block text-[11px] mt-0.5 ${dark ? "text-slate-500" : "text-slate-400"}`}>{r.date}</span>
              </li>
            ))}
          </ul>
        )}
      </Widget>

      <Widget title="Generations Per Day" icon={BarChart3} dark={dark} delay={140}>
        <MiniBars values={tasksPerWeekday(xpEvents, myTasks, currentUser?.id)} dark={dark} />
        <p className={`text-[11px] mt-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>Tasks you finished per day (real completions).</p>
      </Widget>

      <Widget title="Content Pipeline" icon={Workflow} dark={dark} delay={210}>
        <BarList dark={dark} rows={[
          { label: "To do", value: myTasks.filter((t) => t.status === "todo").length, max: Math.max(1, myTasks.length) },
          { label: "In progress", value: myTasks.filter((t) => t.status === "in-progress").length, max: Math.max(1, myTasks.length) },
          { label: "Done", value: myDone.length, max: Math.max(1, myTasks.length) },
        ]} />
      </Widget>

      <Widget title="My Scripts & Tasks" icon={Sparkles} dark={dark} delay={280}>
        <TaskRows tasks={myOpen} users={users} dark={dark} emptyText="Nothing in the pipeline — you're all caught up." showAssignee={false} />
      </Widget>
    </JobShell>
  );
}

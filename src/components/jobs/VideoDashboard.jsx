import { Clapperboard, Film, MessageSquare, BarChart3 } from "lucide-react";
import JobShell from "./JobDashboard.jsx";
import { JOB_CONFIG } from "../../config/jobs.js";
import { useJobCtx, Widget, Empty, MiniBars, BarList, TaskRows, tasksPerWeekday, doneInLast7Days } from "./shared.jsx";

export function VideoStage() {
  return (
    <div className="absolute inset-0" aria-hidden="true">
      <div className="flex gap-1 absolute left-[6%] right-[6%] top-[30%]">
        {[52, 84, 64, 96, 44, 72].map((w, i) => (
          <div key={i} className="job-clip" style={{ width: `${w}px`, background: i % 2 ? "var(--job-accent2)" : "var(--job-accent)", animationDelay: `${i * 0.2}s` }} />
        ))}
      </div>
      <div className="absolute left-[6%] right-[6%] bottom-[26%] flex items-end gap-[3px] h-8">
        {Array.from({ length: 36 }, (_, i) => (
          <span key={i} className="job-wave-bar" style={{ animationDelay: `${(i % 9) * 0.12}s`, background: "var(--job-accent)" }} />
        ))}
      </div>
      <div className="job-playhead" />
      <span className="absolute right-[8%] top-[16%] flex items-center gap-1.5 text-[10px] font-bold text-rose-400">
        <span className="w-2 h-2 rounded-full bg-rose-500 anim-rec-dot" /> REC
      </span>
    </div>
  );
}

export default function VideoDashboard({ setView }) {
  const ctx = useJobCtx();
  const { dark, myTasks, myOpen, myDone, xpEvents, users } = ctx;
  const cfg = JOB_CONFIG["video editor"];
  const inProgress = myTasks.filter((t) => t.status === "in-progress");
  const exportedWeek = doneInLast7Days(myTasks, xpEvents, ctx.currentUser?.id);
  const rendering = myTasks.filter((t) => t.status === "in-progress" && t.progress >= 80);
  const kpis = [
    { label: "Edits In Progress", value: inProgress.length, sub: "my tasks in progress" },
    { label: "Rendering Now", value: rendering.length, sub: "near-complete edits (≥80%)" },
    { label: "Exported This Week", value: exportedWeek, sub: "finished in the last 7 days" },
    { label: "Avg. Turnaround", value: "—", sub: "no timing data tracked" },
  ];
  const tag = `Render queue · ${rendering.length} active`;
  return (
    <JobShell cfg={cfg} kpis={kpis} stage={<VideoStage />} tag={tag} setView={setView} jobKey="video-editor">
      <Widget title="Render Queue" icon={Film} dark={dark} delay={0}>
        {myOpen.length === 0 ? (
          <Empty dark={dark} text="Queue is empty — no open edits assigned to you." />
        ) : (
          <BarList dark={dark} rows={myOpen.slice(0, 5).map((t) => ({ label: t.title, value: t.progress ?? 0, max: 100, sub: `${t.progress ?? 0}%` }))} />
        )}
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          Progress bars are your real task progress — there is no separate render engine connected.
        </p>
      </Widget>

      <Widget title="My Edits" icon={Clapperboard} dark={dark} delay={70}
        action={<button onClick={() => setView("tasks")} className="text-xs font-bold" style={{ color: "var(--job-accent)" }}>Task Board →</button>}>
        <TaskRows tasks={myOpen} users={users} dark={dark} emptyText="No edits assigned to you right now." showAssignee={false} />
      </Widget>

      <Widget title="Exported — this week" icon={BarChart3} dark={dark} delay={140}>
        <MiniBars values={tasksPerWeekday(xpEvents, myTasks, ctx.currentUser?.id)} dark={dark} />
        <p className={`text-[11px] mt-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>Your finished tasks per day.</p>
      </Widget>

      <Widget title="Feedback" icon={MessageSquare} dark={dark} delay={210}>
        {(() => {
          const notes = myTasks.flatMap((t) => (t.notes || []).map((n) => ({ ...n, task: t.title }))).slice(0, 5);
          if (!notes.length) return <Empty dark={dark} text="No notes on your edits yet — feedback lands on the task itself." />;
          return (
            <ul className="space-y-2">
              {notes.map((n) => (
                <li key={n.id} className={`text-sm rounded-2xl px-3 py-2.5 border ${dark ? "border-white/5 bg-white/[0.03]" : "border-slate-100 bg-slate-50"}`}>
                  <span className={`font-semibold ${dark ? "text-white" : "text-slate-900"}`}>{n.text}</span>
                  <span className={`block text-[11px] mt-0.5 ${dark ? "text-slate-500" : "text-slate-400"}`}>{n.task}</span>
                </li>
              ))}
            </ul>
          );
        })()}
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>{myDone.length} edits finished in total.</p>
      </Widget>
    </JobShell>
  );
}

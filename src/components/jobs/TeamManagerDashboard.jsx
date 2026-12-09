import { Crown, Users, Target, BarChart3, CalendarClock } from "lucide-react";
import JobShell from "./JobDashboard.jsx";
import { JOB_CONFIG } from "../../config/jobs.js";
import {
  useJobCtx, Widget, Empty, MiniBars, BarList, TaskRows,
  tasksPerWeekday, initials, isOverdue,
} from "./shared.jsx";

/** Spinning dashed orbit ring around the signed-in member, with real
 *  team members as floating satellite orbs (initials only). */
export function TeamManagerStage() {
  const { users, currentUser } = useJobCtx();
  const satellites = (users || [])
    .filter((u) => u.id !== currentUser?.id)
    .slice(0, 4);
  // Fixed orbit slots so satellites sit around the ring, not on top of it.
  const slots = [
    { left: "18%", top: "12%" },
    { left: "74%", top: "8%" },
    { left: "86%", top: "58%" },
    { left: "8%", top: "62%" },
  ];
  return (
    <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
      <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center">
        <div className="job-orbit-ring absolute inset-0 rounded-full" />
        <div
          className="relative z-10 w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center text-white font-extrabold text-lg sm:text-xl shadow-lg"
          style={{ background: "linear-gradient(135deg, var(--job-accent), var(--job-accent2))" }}
        >
          {initials(currentUser?.name)}
        </div>
        {satellites.map((m, i) => (
          <span
            key={m.id || i}
            title={m.name}
            className="job-orbit-sat absolute z-10 w-9 h-9 rounded-full text-[11px] font-bold text-white flex items-center justify-center shadow"
            style={{
              ...slots[i % slots.length],
              background: "linear-gradient(135deg, var(--job-accent2), var(--job-accent))",
              animationDelay: `${i * 0.9}s`,
            }}
          >
            {initials(m.name)}
          </span>
        ))}
      </div>
    </div>
  );
}

const loadLabel = (n) => (n >= 5 ? "heavy load" : n >= 3 ? "busy" : n >= 1 ? "steady" : "free");

export default function TeamManagerDashboard({ setView }) {
  const ctx = useJobCtx();
  const { dark, tasks, users, xpEvents, currentUser } = ctx;
  const cfg = JOB_CONFIG["team manager"];
  const open = tasks.filter((t) => t.status !== "done");
  const onTrack = open.filter((t) => !isOverdue(t)).length;
  // Members with 5+ open tasks — the honest "need attention" signal.
  const openByMember = users.map((u) => ({
    member: u,
    count: open.filter((t) => t.assigneeId === u.id).length,
  }));
  const needAttention = openByMember.filter((r) => r.count >= 5).length;
  const kpis = [
    { label: "Team Members", value: users.length, sub: "staff on file" },
    { label: "Tasks On Track", value: onTrack, sub: `of ${open.length} open tasks · not overdue` },
    { label: "Need Attention", value: needAttention, sub: "members with 5+ open tasks" },
    { label: "Team Morale", value: "—", sub: "no morale survey connected" },
  ];
  const workloadRows = openByMember
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map((r) => ({
      label: r.member.name || "Unnamed",
      value: r.count,
      max: Math.max(5, ...openByMember.map((x) => x.count)),
      sub: `${r.count} open · ${loadLabel(r.count)}`,
    }));
  return (
    <JobShell cfg={cfg} kpis={kpis} stage={<TeamManagerStage />} tag={cfg.tag} setView={setView} jobKey="team manager">
      <Widget title="Team Workload" icon={Users} dark={dark} delay={0}
        action={<button onClick={() => setView("tasks")} className="text-xs font-bold" style={{ color: "var(--job-accent)" }}>Task Board →</button>}>
        {workloadRows.length === 0 ? (
          <Empty dark={dark} text="No open tasks assigned to anyone — the team is clear." />
        ) : (
          <BarList dark={dark} rows={workloadRows} />
        )}
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          Open task counts per member (real ledger). "Heavy load" means 5+ open tasks.
        </p>
      </Widget>

      <Widget title="Weekly Team Goals" icon={Target} dark={dark} delay={70}>
        <Empty dark={dark} text="No team goals are tracked in the portal yet — goals live as tasks for now." />
      </Widget>

      <Widget title="Tasks Completed" icon={BarChart3} dark={dark} delay={140}>
        <MiniBars values={tasksPerWeekday(xpEvents, tasks, null)} dark={dark} />
        <p className={`text-[11px] mt-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>Team task completions per day (real ledger).</p>
      </Widget>

      <Widget title="Standup & 1-on-1s" icon={CalendarClock} dark={dark} delay={210}
        action={<button onClick={() => setView("schedule")} className="text-xs font-bold" style={{ color: "var(--job-accent)" }}>Schedule →</button>}>
        <Empty dark={dark} text="No standup or 1-on-1 schedule in the portal — use the Schedule view to book one." />
      </Widget>

      <Widget title="My Team — open tasks" icon={Crown} dark={dark} delay={280} span>
        {open.length === 0 ? (
          <Empty dark={dark} text="Nothing open across the team." />
        ) : (
          <TaskRows tasks={open} users={users} dark={dark} emptyText="Nothing open." />
        )}
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          {currentUser?.name ? `${currentUser.name} sees the whole team's open work here.` : "The whole team's open work, in one list."}
        </p>
      </Widget>
    </JobShell>
  );
}

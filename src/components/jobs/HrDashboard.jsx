import { Users, Palmtree, Briefcase, CalendarHeart, Check } from "lucide-react";
import JobShell from "./JobDashboard.jsx";
import { JOB_CONFIG } from "../../config/jobs.js";
import { useJobCtx, Widget, Empty, MiniBars, BarList, AvatarStack, userById, fmtDate } from "./shared.jsx";

export function HrStage() {
  return (
    <div className="absolute inset-0" aria-hidden="true">
      <div className="job-orb" style={{ left: "12%", top: "22%", background: "var(--job-accent)" }} />
      <div className="job-orb job-orb-2" style={{ left: "38%", top: "55%", background: "var(--job-accent2)" }} />
      <div className="job-orb job-orb-3" style={{ left: "64%", top: "18%", background: "var(--job-accent)" }} />
      <div className="job-orb job-orb-2" style={{ left: "84%", top: "58%", background: "var(--job-accent2)" }} />
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 800 200" preserveAspectRatio="none">
        <polygon
          points="100,45 310,120 520,40 680,120"
          fill="none" stroke="var(--job-accent)" strokeWidth="1.5" strokeDasharray="8 6"
          className="job-dash" opacity="0.7"
        />
      </svg>
    </div>
  );
}

export default function HrDashboard({ setView }) {
  const ctx = useJobCtx();
  const { dark, users, leaveRequests, pendingApprovals, decideLeave, can, tasks } = ctx;
  const cfg = JOB_CONFIG.hr;
  const pending = leaveRequests.filter((l) => l.status === "pending");
  const canDecide = can("manageStaff");
  // No attendance table exists — honest empty state, not invented presence.
  const attendance = [
    { label: "Mon", value: 0 }, { label: "Tue", value: 0 }, { label: "Wed", value: 0 },
    { label: "Thu", value: 0 }, { label: "Fri", value: 0 }, { label: "Sat", value: 0 }, { label: "Sun", value: 0 },
  ];
  const hasAttendance = false;
  const kpis = [
    { label: "Total Staff", value: users.length, sub: "registered members" },
    { label: "Present Today", value: "—", sub: "no attendance tracking yet" },
    { label: "Leave Pending", value: pending.length, sub: "requests awaiting a decision" },
    { label: "Open Positions", value: "—", sub: "no hiring board connected" },
  ];
  return (
    <JobShell cfg={cfg} kpis={kpis} stage={<HrStage />} tag={cfg.tag} setView={setView} jobKey="hr">
      <Widget title="Leave Requests" icon={Palmtree} dark={dark} delay={0}
        action={<button onClick={() => setView("admin-leave")} className="text-xs font-bold" style={{ color: "var(--job-accent)" }}>Open Leave →</button>}>
        {pending.length === 0 ? (
          <Empty dark={dark} text="No leave requests waiting — all clear." />
        ) : (
          <ul className="space-y-2">
            {pending.slice(0, 5).map((l) => {
              const u = userById(users, l.userId);
              return (
                <li key={l.id} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 border ${dark ? "border-white/5 bg-white/[0.03]" : "border-slate-100 bg-slate-50"}`}>
                  <AvatarStack members={u ? [u] : []} dark={dark} max={1} />
                  <div className="min-w-0 flex-1">
                    <div className={`text-sm font-semibold truncate ${dark ? "text-white" : "text-slate-900"}`}>{u?.name || "Member"}</div>
                    <div className={`text-[11px] ${dark ? "text-slate-500" : "text-slate-400"}`}>
                      {l.type} · {fmtDate(l.startDate)} → {fmtDate(l.endDate)}{l.reason ? ` · ${l.reason}` : ""}
                    </div>
                  </div>
                  {canDecide && (
                    <button
                      onClick={() => decideLeave(l.id, "approved")}
                      className="shrink-0 flex items-center gap-1 text-xs font-bold text-white px-3 py-2 rounded-xl"
                      style={{ background: "var(--job-accent)" }}
                    >
                      <Check size={13} /> Approve
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Widget>

      <Widget title="Attendance — this week" icon={Users} dark={dark} delay={70}>
        {hasAttendance ? <MiniBars values={attendance} dark={dark} /> : (
          <Empty dark={dark} text="Attendance isn't tracked in the portal yet — connect an attendance source to fill this chart." />
        )}
      </Widget>

      <Widget title="Hiring Pipeline" icon={Briefcase} dark={dark} delay={140}>
        {pendingApprovals.length === 0 ? (
          <Empty dark={dark} text="No one is waiting for approval right now." />
        ) : (
          <BarList dark={dark} rows={[
            { label: "Requests waiting", value: pendingApprovals.filter((r) => r.status === "pending").length, max: Math.max(1, pendingApprovals.length) },
            { label: "New members this month", value: users.length, max: Math.max(1, users.length) },
          ]} />
        )}
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          Pipeline is built from real approval requests — there is no separate hiring board yet.
        </p>
      </Widget>

      <Widget title="Special Days" icon={CalendarHeart} dark={dark} delay={210}>
        <Empty dark={dark} text="No birthdays or anniversaries on file — member profiles don't store dates yet." />
        <p className={`text-[11px] ${dark ? "text-slate-500" : "text-slate-400"}`}>
          {tasks.filter((t) => t.status !== "done").length} open tasks across the studio right now.
        </p>
      </Widget>
    </JobShell>
  );
}

import { GraduationCap, BookOpen, User, Trophy, BarChart3 } from "lucide-react";
import JobShell from "./JobDashboard.jsx";
import { JOB_CONFIG } from "../../config/jobs.js";
import { useJobCtx, Widget, Empty, MiniBars, BarList, TaskRows, AvatarStack, userById, tasksPerWeekday } from "./shared.jsx";
import { BADGES } from "../../lib/gamification.js";

export function InternStage() {
  const steps = [34, 52, 70, 88, 106, 124, 142];
  return (
    <div className="absolute inset-0" aria-hidden="true">
      <div className="absolute left-[8%] bottom-[18%] flex items-end gap-1.5">
        {steps.map((h, i) => (
          <div key={i} className="job-stair" style={{ height: h, animationDelay: `${i * 0.18}s`, background: i === steps.length - 1 ? "var(--job-accent2)" : "var(--job-accent)" }} />
        ))}
      </div>
      <span className="job-star" style={{ left: "52%", top: "20%" }}>✦</span>
      <span className="job-star job-star-2" style={{ left: "72%", top: "42%" }}>✦</span>
      <div className="job-xp-chip">+20 XP</div>
    </div>
  );
}

export default function InternDashboard({ setView }) {
  const ctx = useJobCtx();
  const { dark, myTasks, myOpen, myDone, stats, xpEvents, users, currentUser } = ctx;
  const cfg = JOB_CONFIG.intern;
  const totalSteps = 7;
  const step = Math.min(totalSteps, 1 + Math.floor((stats.done / 2)));
  const kpis = [
    { label: "XP", value: stats.xp, sub: `${stats.level.name} · Level ${stats.level.level}` },
    { label: "Tasks Done", value: stats.done, sub: `${myOpen.length} still open` },
    { label: "Badges Earned", value: stats.badges.length, sub: `of ${BADGES.length} badges` },
    { label: "Learning Streak", value: stats.streak, suffix: stats.streak === 1 ? " day" : " days", sub: "consecutive days finishing tasks" },
  ];
  // Mentor: the admin (or a core member) — real, derived. There is no
  // dedicated mentor field on profiles yet.
  const mentor = users.find((u) => u.role === "admin") || users.find((u) => u.role === "core") || null;
  const badgeDefs = BADGES.filter((b) => stats.badges.includes(b.id));
  return (
    <JobShell cfg={cfg} kpis={kpis} stage={<InternStage />} tag={`Learning path · step ${step}/${totalSteps}`} setView={setView} jobKey="intern">
      <Widget title="My Tasks" icon={BookOpen} dark={dark} delay={0}
        action={<button onClick={() => setView("tasks")} className="text-xs font-bold" style={{ color: "var(--job-accent)" }}>Task Board →</button>}>
        <TaskRows tasks={myOpen} users={users} dark={dark} emptyText="No tasks assigned — ask your mentor for your next step." showAssignee={false} />
      </Widget>

      <Widget title="Learning Path" icon={GraduationCap} dark={dark} delay={70}>
        <BarList dark={dark} rows={[
          { label: "First task done", value: stats.done >= 1 ? 1 : 0, max: 1, sub: stats.done >= 1 ? "done" : "not yet" },
          { label: "5 tasks done", value: Math.min(5, stats.done), max: 5 },
          { label: "10 tasks done", value: Math.min(10, stats.done), max: 10 },
          { label: "First report filed", value: stats.reportCount >= 1 ? 1 : 0, max: 1, sub: stats.reportCount >= 1 ? "done" : "not yet" },
          { label: "3-day streak", value: Math.min(3, stats.streak), max: 3 },
        ]} />
      </Widget>

      <Widget title="My Mentor" icon={User} dark={dark} delay={140}>
        {mentor ? (
          <div className="flex items-center gap-3">
            <AvatarStack members={[mentor]} dark={dark} max={1} />
            <div>
              <div className={`font-bold ${dark ? "text-white" : "text-slate-900"}`}>{mentor.name}</div>
              <div className={`text-xs ${dark ? "text-slate-400" : "text-slate-500"}`}>{mentor.title || mentor.role} · your go-to for questions</div>
            </div>
          </div>
        ) : (
          <Empty dark={dark} text="No mentor assigned yet — no admin or core member on file." />
        )}
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          Mentor is the studio admin (or a core member) — there is no dedicated mentor field yet.
        </p>
      </Widget>

      <Widget title="XP — this week" icon={BarChart3} dark={dark} delay={210}>
        <MiniBars values={tasksPerWeekday(xpEvents, myTasks, currentUser?.id)} dark={dark} />
        <p className={`text-[11px] mt-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>Tasks you finished per day.</p>
      </Widget>

      <Widget title="My Badges" icon={Trophy} dark={dark} delay={280} span>
        {badgeDefs.length === 0 ? (
          <Empty dark={dark} text={`No badges yet — finish your first task to earn "First Shot".`} />
        ) : (
          <div className="flex gap-2 flex-wrap">
            {badgeDefs.map((b) => (
              <span key={b.id} className={`text-xs font-bold px-3 py-2 rounded-xl ${dark ? "bg-white/5 text-slate-200" : "bg-slate-100 text-slate-700"}`}>
                🏅 {b.name} — {b.desc}
              </span>
            ))}
          </div>
        )}
        <p className={`text-[11px] mt-3 ${dark ? "text-slate-500" : "text-slate-400"}`}>
          {myDone.length} tasks done · {stats.reportCount} reports filed · best streak {stats.streak} day{stats.streak === 1 ? "" : "s"}.
        </p>
      </Widget>
    </JobShell>
  );
}

import { useMemo, useState } from "react";
import { FolderKanban, Users, AlertTriangle, CalendarClock, BarChart3 } from "lucide-react";
import JobShell from "./JobDashboard.jsx";
import { JOB_CONFIG } from "../../config/jobs.js";
import {
  useJobCtx, Widget, Empty, MiniBars, BarList, TaskRows, AvatarStack,
  userById, fmtDate, tasksPerWeekday, isOverdue,
} from "./shared.jsx";

export function PmStage() {
  return (
    <div className="absolute inset-0" aria-hidden="true">
      {[12, 30, 48, 66].map((top, i) => (
        <div key={top} className="job-gantt-bar" style={{ top: `${top}%`, width: `${58 - i * 9}%`, animationDelay: `${i * 0.35}s` }} />
      ))}
      <div className="job-gantt-today" style={{ left: "62%" }}>
        <span className="job-gantt-pill">TODAY</span>
      </div>
    </div>
  );
}

/* Normalise a project from whatever shape the projects tables use. */
function normProject(p) {
  return {
    id: p.id,
    name: p.name || p.title || "Untitled project",
    type: p.type || p.category || "",
    status: p.status || "",
    deadline: p.deadline || p.due_date || p.dueDate || null,
  };
}

function projectTasks(tasks, project) {
  return tasks.filter((t) => t.projectId === project.id || t.project === project.name);
}

function projectMembers(ctx, project) {
  const { membersByProject, projectMembers, users } = ctx;
  const byMap = membersByProject?.[project.id];
  if (Array.isArray(byMap) && byMap.length) {
    return byMap.map((m) => (typeof m === "string" ? userById(users, m) : m)).filter(Boolean);
  }
  if (Array.isArray(projectMembers) && projectMembers.length) {
    const ids = projectMembers
      .filter((pm) => pm.projectId === project.id || pm.project_id === project.id)
      .map((pm) => pm.userId || pm.user_id || pm.memberId);
    if (ids.length) return ids.map((id) => userById(users, id)).filter(Boolean);
  }
  // Fallback: members are the people assigned to this project's tasks.
  const ids = [...new Set(projectTasks(ctx.tasks, project).map((t) => t.assigneeId).filter(Boolean))];
  return ids.map((id) => userById(users, id)).filter(Boolean);
}

export default function PmDashboard({ setView }) {
  const ctx = useJobCtx();
  const { dark, tasks, users } = ctx;
  const cfg = JOB_CONFIG["project manager"];
  // Visibility-scoped list from AppContext (admins: all; others: only
  // projects they manage / belong to). Falls back to `projects` if the
  // teammate's layer isn't present yet.
  const rawProjects = ctx.myProjects ?? ctx.projects ?? [];
  const projects = useMemo(() => rawProjects.map(normProject), [rawProjects]);
  const [localSel, setLocalSel] = useState(null);
  // Prefer the shared selection (teammate's AppContext) when it exists.
  const selectedId = ctx.selectedProjectId ?? localSel;
  const selectProject = (id) => {
    if (ctx.setSelectedProjectId) ctx.setSelectedProjectId(id);
    else setLocalSel(id);
  };
  const selected = projects.find((p) => p.id === selectedId) || projects[0] || null;

  const scopedTasks = selected ? projectTasks(tasks, selected) : ctx.myTasks;
  const scopedDone = scopedTasks.filter((t) => t.status === "done");
  const scopedOpen = scopedTasks.filter((t) => t.status !== "done");
  const progress = scopedTasks.length ? Math.round((scopedDone.length / scopedTasks.length) * 100) : 0;
  const members = selected ? projectMembers(ctx, selected) : [];
  const atRisk = scopedTasks.filter((t) => isOverdue(t) || t.priority === "High").length;
  const deadlines = [...scopedOpen]
    .filter((t) => t.dueDate)
    .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""))
    .slice(0, 5);

  const kpis = selected ? [
    { label: "Team Size", value: members.length, sub: selected.name },
    { label: "Open Tasks", value: scopedOpen.length, sub: `${scopedDone.length} done` },
    { label: "Progress", value: progress, suffix: "%", sub: `${scopedDone.length} of ${scopedTasks.length} tasks` },
    { label: "At Risk", value: atRisk, sub: "overdue or high priority" },
  ] : [
    { label: "Team Size", value: users.length, sub: "whole studio" },
    { label: "Open Tasks", value: ctx.myOpen.length, sub: "assigned to me" },
    { label: "Progress", value: ctx.myTasks.length ? Math.round((ctx.myDone.length / ctx.myTasks.length) * 100) : 0, suffix: "%", sub: "my tasks" },
    { label: "At Risk", value: ctx.myTasks.filter((t) => isOverdue(t)).length, sub: "my overdue tasks" },
  ];

  const tag = selected ? `${selected.name} · ${members.length} member${members.length === 1 ? "" : "s"}` : cfg.tag;

  const switcher = (
    <div className="mb-5">
      <div className="flex items-center gap-2 mb-3 px-1">
        <FolderKanban size={16} style={{ color: "var(--job-accent)" }} />
        <h3 className={`font-bold text-sm ${dark ? "text-white" : "text-slate-900"}`}>Mere Projects</h3>
      </div>
      {projects.length === 0 ? (
        <div className="glass rounded-3xl p-5">
          <Empty dark={dark} text="No projects yet — the projects tables aren't live in this portal. Showing your own tasks below instead." />
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {projects.map((p) => {
            const pt = projectTasks(tasks, p);
            const done = pt.filter((t) => t.status === "done").length;
            const pct = pt.length ? Math.round((done / pt.length) * 100) : 0;
            const pm = projectMembers(ctx, p);
            const active = selected?.id === p.id;
            return (
              <button
                key={p.id}
                onClick={() => selectProject(p.id)}
                className={`glass rounded-3xl p-4 text-left transition card-lift ${active ? "ring-2" : ""}`}
                style={active ? { "--tw-ring-color": "var(--job-accent)" } : undefined}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className={`font-bold text-sm ${dark ? "text-white" : "text-slate-900"}`}>{p.name}</span>
                  {p.status && (
                    <span className="text-[10px] font-bold px-2 py-1 rounded-lg text-white shrink-0" style={{ background: "var(--job-accent)" }}>
                      {p.status}
                    </span>
                  )}
                </div>
                {p.type && <div className={`text-[11px] mb-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>{p.type}</div>}
                <div className="flex items-center justify-between mb-2">
                  <AvatarStack members={pm} dark={dark} max={4} />
                  <span className={`text-[11px] ${dark ? "text-slate-400" : "text-slate-500"}`}>{pm.length} member{pm.length === 1 ? "" : "s"}</span>
                </div>
                <div className={`h-2 rounded-full overflow-hidden mb-1.5 ${dark ? "bg-white/10" : "bg-slate-200"}`}>
                  <div className="h-full rounded-full job-bar-fill" style={{ "--job-w": `${pct}%`, background: "linear-gradient(90deg, var(--job-accent), var(--job-accent2))" }} />
                </div>
                <div className={`text-[11px] flex justify-between ${dark ? "text-slate-400" : "text-slate-500"}`}>
                  <span>{pct}% complete</span>
                  <span>{p.deadline ? `due ${fmtDate(p.deadline)}` : "no deadline"}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  const teamRows = members.map((m) => {
    const mine = scopedTasks.filter((t) => t.assigneeId === m.id);
    return { member: m, assigned: mine.length, open: mine.filter((t) => t.status !== "done").length };
  });

  return (
    <JobShell cfg={cfg} kpis={kpis} stage={<PmStage />} tag={tag} setView={setView} jobKey={`pm-${selected?.id || "none"}`}>
      <div className="md:col-span-2">{switcher}</div>

      <Widget title={selected ? `Team — ${selected.name}` : "My Team (no project yet)"} icon={Users} dark={dark} delay={0}>
        {teamRows.length === 0 ? (
          <Empty dark={dark} text={selected ? "No members on this project yet." : "No project selected — your own tasks are shown below."} />
        ) : (
          <ul className="space-y-2">
            {teamRows.map(({ member, assigned, open }) => (
              <li key={member.id} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 border ${dark ? "border-white/5 bg-white/[0.03]" : "border-slate-100 bg-slate-50"}`}>
                <AvatarStack members={[member]} dark={dark} max={1} />
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-semibold truncate ${dark ? "text-white" : "text-slate-900"}`}>{member.name}</div>
                  <div className={`text-[11px] ${dark ? "text-slate-500" : "text-slate-400"}`}>{member.title || member.role || "Member"}</div>
                </div>
                <span className={`text-[11px] font-mono ${dark ? "text-slate-400" : "text-slate-500"}`}>{assigned} assigned · {open} open</span>
              </li>
            ))}
          </ul>
        )}
      </Widget>

      <Widget title="Project Health" icon={BarChart3} dark={dark} delay={70}>
        <BarList dark={dark} rows={[
          { label: "Done", value: scopedDone.length, max: Math.max(1, scopedTasks.length) },
          { label: "In progress", value: scopedTasks.filter((t) => t.status === "in-progress").length, max: Math.max(1, scopedTasks.length) },
          { label: "To do", value: scopedTasks.filter((t) => t.status === "todo").length, max: Math.max(1, scopedTasks.length) },
          { label: "Overdue", value: scopedTasks.filter((t) => isOverdue(t)).length, max: Math.max(1, scopedTasks.length) },
        ]} />
      </Widget>

      <Widget title="Task Board" icon={FolderKanban} dark={dark} delay={140} span>
        {scopedTasks.length === 0 ? (
          <Empty dark={dark} text="No tasks in this project yet." />
        ) : (
          <div className="grid sm:grid-cols-3 gap-3">
            {["todo", "in-progress", "done"].map((status) => {
              const col = scopedTasks.filter((t) => t.status === status);
              return (
                <div key={status} className={`rounded-2xl p-3 border ${dark ? "border-white/5 bg-white/[0.02]" : "border-slate-100 bg-slate-50"}`}>
                  <div className={`text-[11px] font-bold uppercase tracking-wider mb-2 ${dark ? "text-slate-400" : "text-slate-500"}`}>
                    {status === "todo" ? "To Do" : status === "in-progress" ? "In Progress" : "Done"} · {col.length}
                  </div>
                  <ul className="space-y-2">
                    {col.slice(0, 4).map((t) => (
                      <li key={t.id} className={`text-xs font-semibold rounded-xl px-2.5 py-2 ${dark ? "bg-white/5 text-slate-200" : "bg-white text-slate-700 border border-slate-100"}`}>
                        {t.title}
                        <span className={`block font-normal mt-0.5 ${dark ? "text-slate-500" : "text-slate-400"}`}>
                          {userById(users, t.assigneeId)?.name || "Unassigned"}{t.dueDate ? ` · ${fmtDate(t.dueDate)}` : ""}
                        </span>
                      </li>
                    ))}
                    {col.length === 0 && <li className={`text-xs ${dark ? "text-slate-600" : "text-slate-400"}`}>Empty</li>}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </Widget>

      <Widget title="Upcoming Deadlines" icon={CalendarClock} dark={dark} delay={210}>
        {deadlines.length === 0 ? (
          <Empty dark={dark} text="No dated tasks coming up in this scope." />
        ) : (
          <ul className="space-y-2">
            {deadlines.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 text-sm">
                <span className={`font-semibold truncate ${dark ? "text-white" : "text-slate-900"}`}>{t.title}</span>
                <span className={`text-xs font-mono shrink-0 ${isOverdue(t) ? "text-rose-500 font-bold" : dark ? "text-slate-400" : "text-slate-500"}`}>{fmtDate(t.dueDate)}</span>
              </li>
            ))}
          </ul>
        )}
      </Widget>

      <Widget title="Tasks Completed — this week" icon={BarChart3} dark={dark} delay={280}>
        <MiniBars values={tasksPerWeekday(ctx.xpEvents, scopedTasks, null)} dark={dark} />
        <p className={`text-[11px] mt-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>Real completions in this project, per day.</p>
      </Widget>
    </JobShell>
  );
}

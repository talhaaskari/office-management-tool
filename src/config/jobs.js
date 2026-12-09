/**
 * PER-JOB DASHBOARD CONFIG — one dashboard per job title.
 * Business-agnostic: values here are the defaults (Peace flavour);
 * no personal data, no sample people/numbers/projects — every number
 * on screen is derived from real AppContext data at render time.
 *
 * Keys are normalized job titles (lowercase, trimmed, single spaces).
 * matchJobTitle() resolves a profile's `title` to a key.
 */

export const JOB_KEYS = [
  "hr",
  "creative head",
  "project manager",
  "video editor",
  "graphic designer",
  "ai content creator",
  "social media manager",
  "intern",
  "ai agent",
  "developer",
  "team manager",
  "programmer",
  "seo",
];

/** Aliases / common variants that map onto a canonical key. */
const ALIASES = {
  pm: "project manager",
  "human resources": "hr",
  "human resource": "hr",
  "hr manager": "hr",
  "creative director": "creative head",
  "social media": "social media manager",
  "content creator": "ai content creator",
  dev: "developer",
  "software developer": "developer",
  "software engineer": "developer",
  "video editing": "video editor",
  "graphic design": "graphic designer",
  "team lead": "team manager",
  "seo specialist": "seo",
  "seo expert": "seo",
};

export function normalizeJobTitle(title) {
  return String(title || "").toLowerCase().trim().replace(/\s+/g, " ");
}

/**
 * Resolve a profile title to a JOB_CONFIG key, or null when it matches
 * no job (caller falls back to the existing role-based home).
 * Exact normalized match first, then alias, then a contains-match so
 * titles like "Senior Video Editor" still resolve.
 */
export function matchJobTitle(title) {
  const t = normalizeJobTitle(title);
  if (!t) return null;
  if (JOB_CONFIG[t]) return t;
  if (ALIASES[t]) return ALIASES[t];
  for (const key of JOB_KEYS) {
    if (t.includes(key) || key.includes(t)) return key;
  }
  for (const [alias, key] of Object.entries(ALIASES)) {
    if (t.includes(alias)) return key;
  }
  return null;
}

/**
 * Per-job config. `nav` / `ctas` reference real App views where one
 * exists (`view`); a null view means the action has no portal screen
 * yet and the button navigates to the closest real view instead.
 * `kpiDefs` are labels only — values are computed live per job.
 */
export const JOB_CONFIG = {
  hr: {
    key: "hr",
    label: "HR",
    title: "HR",
    c: "#7c5cff",
    c2: "#00b8a9",
    greeting: "Your people, at a glance.",
    tag: "Team pulse · live",
    animation: "orbs",
    nav: [
      { label: "Dashboard", view: "home" },
      { label: "Employees", view: "admin-staff" },
      { label: "Attendance", view: "schedule" },
      { label: "Leave Requests", view: "admin-leave" },
      { label: "Hiring", view: "admin-approvals" },
      { label: "Announcements", view: "admin-announcements" },
    ],
    ctas: [
      { label: "Approve Leaves", view: "admin-leave", perm: "manageStaff" },
      { label: "Add Employee", view: "admin-staff", perm: "manageStaff" },
    ],
    kpiDefs: ["Total Staff", "Present Today", "Leave Pending", "Open Positions"],
  },
  "creative head": {
    key: "creative head",
    label: "Creative Head",
    title: "Creative Head",
    c: "#ff5c8a",
    c2: "#ff9f43",
    greeting: "The brand, in full colour.",
    tag: "Brand canvas · live",
    animation: "wheel",
    nav: [
      { label: "Dashboard", view: "home" },
      { label: "Campaigns", view: "tasks" },
      { label: "Approvals", view: "admin-approvals" },
      { label: "Moodboards", view: "wall" },
      { label: "Brand Assets", view: "admin-branding" },
      { label: "Creative Team", view: "admin-staff" },
    ],
    ctas: [
      { label: "Review Designs", view: "tasks" },
      { label: "New Campaign", view: "tasks" },
    ],
    kpiDefs: ["Active Campaigns", "Pending Approvals", "Designs This Week", "Brand Score"],
  },
  "project manager": {
    key: "project manager",
    label: "Project Manager",
    title: "Project Manager",
    c: "#2f7bff",
    c2: "#00c2ff",
    greeting: "Every project, on one timeline.",
    tag: "Timeline · on track",
    animation: "gantt",
    nav: [
      { label: "Dashboard", view: "home" },
      { label: "Projects", view: "tasks" },
      { label: "Tasks", view: "tasks" },
      { label: "Deadlines", view: "schedule" },
      { label: "Project Teams", view: "admin-staff" },
      { label: "Reports", view: "admin-reports" },
    ],
    ctas: [
      { label: "New Project", view: "tasks" },
      { label: "Add Team Member", view: "admin-staff", perm: "manageStaff" },
    ],
    kpiDefs: ["Team Size", "Open Tasks", "Progress", "At Risk"],
  },
  "video editor": {
    key: "video editor",
    label: "Video Editor",
    title: "Video Editor",
    c: "#e83e6b",
    c2: "#7c3aed",
    greeting: "Cut. Render. Ship.",
    tag: "Render queue · live",
    animation: "timeline",
    nav: [
      { label: "Dashboard", view: "home" },
      { label: "My Edits", view: "tasks" },
      { label: "Render Queue", view: "tasks" },
      { label: "Assets", view: "wall" },
      { label: "Deadlines", view: "schedule" },
      { label: "Exports", view: "report" },
    ],
    ctas: [
      { label: "Open Timeline", view: "schedule" },
      { label: "Export Video", view: "report" },
    ],
    kpiDefs: ["Edits In Progress", "Rendering Now", "Exported This Week", "Avg. Turnaround"],
  },
  "graphic designer": {
    key: "graphic designer",
    label: "Graphic Designer",
    title: "Graphic Designer",
    c: "#f59e0b",
    c2: "#ef4444",
    greeting: "Today's canvas is blank. Fill it.",
    tag: "Canvas · shapes live",
    animation: "blob",
    nav: [
      { label: "Dashboard", view: "home" },
      { label: "My Designs", view: "tasks" },
      { label: "Templates", view: "wall" },
      { label: "Asset Library", view: "wall" },
      { label: "Reviews", view: "tasks" },
      { label: "Exports", view: "report" },
    ],
    ctas: [
      { label: "New Design", view: "tasks" },
      { label: "Upload Asset", view: "wall" },
    ],
    kpiDefs: ["Designs In Progress", "Awaiting Review", "Done This Week", "Templates"],
  },
  "ai content creator": {
    key: "ai content creator",
    label: "AI Content Creator",
    title: "AI Content Creator",
    c: "#8b5cf6",
    c2: "#ec4899",
    greeting: "Prompt it. Polish it. Publish it.",
    tag: "Generating · sparkles on",
    animation: "typewriter",
    nav: [
      { label: "Dashboard", view: "home" },
      { label: "AI Studio", view: "tasks" },
      { label: "Generations", view: "report" },
      { label: "Scripts", view: "tasks" },
      { label: "AI Visuals", view: "wall" },
      { label: "Prompt Library", view: "suggestions" },
    ],
    ctas: [
      { label: "Generate Content", view: "tasks" },
      { label: "New Prompt", view: "suggestions" },
    ],
    kpiDefs: ["Generated Today", "In Queue", "Approved", "Credits Left"],
  },
  "social media manager": {
    key: "social media manager",
    label: "Social Media Manager",
    title: "Social Media Manager",
    c: "#06b6d4",
    c2: "#3b82f6",
    greeting: "The feed never sleeps. Neither do you.",
    tag: "Engagement · rising",
    animation: "hearts",
    nav: [
      { label: "Dashboard", view: "home" },
      { label: "Content Calendar", view: "schedule" },
      { label: "Scheduled", view: "schedule" },
      { label: "Analytics", view: "admin-reports" },
      { label: "Inbox", view: "admin-suggestions" },
      { label: "Engagement", view: "wall" },
    ],
    ctas: [
      { label: "Schedule Post", view: "schedule" },
      { label: "View Analytics", view: "admin-reports" },
    ],
    kpiDefs: ["Scheduled Posts", "Reach This Week", "New Followers", "Unread DMs"],
  },
  intern: {
    key: "intern",
    label: "Intern",
    title: "Intern",
    c: "#22c55e",
    c2: "#84cc16",
    greeting: "One step at a time — you're climbing.",
    tag: "Learning path · live",
    animation: "staircase",
    nav: [
      { label: "Dashboard", view: "home" },
      { label: "My Learning", view: "schedule" },
      { label: "My Tasks", view: "tasks" },
      { label: "My Mentor", view: "admin-staff" },
      { label: "Badges", view: "leaderboard" },
      { label: "Schedule", view: "schedule" },
    ],
    ctas: [
      { label: "Continue Learning", view: "schedule" },
      { label: "View Tasks", view: "tasks" },
    ],
    kpiDefs: ["XP", "Tasks Done", "Badges Earned", "Learning Streak"],
  },
  "ai agent": {
    key: "ai agent",
    label: "AI Agent",
    title: "AI Agent",
    c: "#6366f1",
    c2: "#06b6d4",
    greeting: "All systems nominal. Watching the floor.",
    tag: "Workflows · all systems go",
    animation: "network",
    nav: [
      { label: "Dashboard", view: "home" },
      { label: "Workflows", view: "tasks" },
      { label: "Runs Today", view: "admin-reports" },
      { label: "Alerts", view: "admin-suggestions" },
      { label: "Logs", view: "admin-reports" },
      { label: "Performance", view: "leaderboard" },
    ],
    ctas: [
      { label: "Run Workflow", view: "tasks" },
      { label: "View Logs", view: "admin-reports" },
    ],
    kpiDefs: ["Runs Today", "Active Workflows", "Time Saved", "Alerts"],
  },
  developer: {
    key: "developer",
    label: "Developer",
    title: "Developer",
    c: "#0ea5e9",
    c2: "#22c55e",
    greeting: "Ship it. Then ship the fix.",
    tag: "Deploy · production live",
    animation: "code",
    nav: [
      { label: "Dashboard", view: "home" },
      { label: "Pull Requests", view: "tasks" },
      { label: "Deploys", view: "admin-reports" },
      { label: "Bugs", view: "tasks" },
      { label: "Repositories", view: "wall" },
      { label: "Uptime", view: "wall" },
    ],
    ctas: [
      { label: "New Deploy", view: "admin-reports" },
      { label: "Review PRs", view: "tasks" },
    ],
    kpiDefs: ["Open PRs", "Deploys This Week", "Open Bugs", "Uptime"],
  },
  "team manager": {
    key: "team manager",
    label: "Team Manager",
    title: "Team Manager",
    c: "#0f766e",
    c2: "#d97706",
    greeting: "Team tumhare saath hai.",
    tag: "Team hub · live",
    animation: "orbit",
    nav: [
      { label: "Dashboard", view: "home" },
      { label: "My Team", view: "admin-staff" },
      { label: "Standups", view: "schedule" },
      { label: "Workload", view: "tasks" },
      { label: "Performance", view: "leaderboard" },
      { label: "1-on-1s", view: "schedule" },
    ],
    ctas: [
      { label: "Start Standup", view: "schedule" },
      { label: "Assign Task", view: "tasks" },
    ],
    kpiDefs: ["Team Members", "Tasks On Track", "Need Attention", "Team Morale"],
  },
  programmer: {
    key: "programmer",
    label: "Programmer",
    title: "Programmer",
    c: "#6d28d9",
    c2: "#16a34a",
    greeting: "Code compile ho raha hai.",
    tag: "Editor · live",
    animation: "codefall",
    nav: [
      { label: "Dashboard", view: "home" },
      { label: "My Code", view: "tasks" },
      { label: "Debug Queue", view: "tasks" },
      { label: "Modules", view: "tasks" },
      { label: "Code Reviews", view: "tasks" },
      { label: "Console", view: "admin-reports" },
    ],
    ctas: [
      { label: "Open Editor", view: "tasks" },
      { label: "Run Tests", view: "admin-reports" },
    ],
    kpiDefs: ["Lines This Week", "Bugs Fixed", "Tests Passing", "Modules Done"],
  },
  seo: {
    key: "seo",
    label: "SEO Specialist",
    title: "SEO Specialist",
    c: "#c2410c",
    c2: "#15803d",
    greeting: "Rankings upar ja rahi hain.",
    tag: "Rankings · live",
    animation: "ranking",
    nav: [
      { label: "Dashboard", view: "home" },
      { label: "Keywords", view: "tasks" },
      { label: "Rankings", view: "admin-reports" },
      { label: "Content Audit", view: "tasks" },
      { label: "Backlinks", view: "wall" },
      { label: "Reports", view: "admin-reports" },
    ],
    ctas: [
      { label: "Keyword Research", view: "tasks" },
      { label: "SEO Audit", view: "admin-reports" },
    ],
    kpiDefs: ["Organic Traffic", "Keywords Top 10", "Avg. Position", "Backlinks"],
  },
};

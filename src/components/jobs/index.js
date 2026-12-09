/**
 * Registry: job key → dashboard component.
 * StudioHome resolves the current user's title via matchJobTitle()
 * and renders the matching dashboard; unknown titles fall back to
 * the existing role-based home (see StudioHome.jsx).
 */
import HrDashboard from "./HrDashboard.jsx";
import CreativeDashboard from "./CreativeDashboard.jsx";
import PmDashboard from "./PmDashboard.jsx";
import VideoDashboard from "./VideoDashboard.jsx";
import GraphicDashboard from "./GraphicDashboard.jsx";
import AiContentDashboard from "./AiContentDashboard.jsx";
import SmmDashboard from "./SmmDashboard.jsx";
import InternDashboard from "./InternDashboard.jsx";
import AiAgentDashboard from "./AiAgentDashboard.jsx";
import DevDashboard from "./DevDashboard.jsx";

export const JOB_COMPONENTS = {
  hr: HrDashboard,
  "creative head": CreativeDashboard,
  "project manager": PmDashboard,
  "video editor": VideoDashboard,
  "graphic designer": GraphicDashboard,
  "ai content creator": AiContentDashboard,
  "social media manager": SmmDashboard,
  intern: InternDashboard,
  "ai agent": AiAgentDashboard,
  developer: DevDashboard,
};

export function getJobComponent(jobKey) {
  return JOB_COMPONENTS[jobKey] || null;
}

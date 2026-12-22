import type { Timestamp } from 'firebase/firestore';

export type Role = 'owner' | 'admin' | 'manager' | 'member' | 'client';
export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed';
export type ProjectHealth = 'on_track' | 'at_risk' | 'off_track';
export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type MilestoneStatus = 'planned' | 'in_progress' | 'completed' | 'delayed';
export type DocCategory = 'brief' | 'spec' | 'contract' | 'meeting_notes' | 'resource';
export type NotificationType = 'task' | 'comment' | 'milestone' | 'project' | 'team';
export type TargetType = 'workspace' | 'project' | 'task' | 'milestone' | 'document' | 'member' | 'template';

export type NavView =
  | 'dashboard'
  | 'projects'
  | 'project_detail'
  | 'my_tasks'
  | 'workload'
  | 'reports'
  | 'templates'
  | 'team'
  | 'activity';

export type ProjectTab =
  | 'board'
  | 'list'
  | 'calendar'
  | 'timeline'
  | 'milestones'
  | 'documents'
  | 'discussion';

export const FIELD_LIMITS = {
  id: 128,
  wsName: 100,
  wsDesc: 400,
  industry: 60,
  displayName: 100,
  title: 100,
  department: 80,
  projectName: 120,
  projectCode: 12,
  projectDesc: 1200,
  clientName: 100,
  taskCode: 24,
  taskTitle: 180,
  taskDesc: 2000,
  milestoneTitle: 140,
  milestoneDesc: 800,
  docTitle: 160,
  docContent: 12000,
  url: 500,
  messageBody: 2000,
  activityAction: 120,
  activityTarget: 180,
  notifTitle: 140,
  notifMessage: 400,
  templateName: 120,
  templateCategory: 60,
  templateDesc: 600,
  tagsMax: 8,
  tagLen: 160,
  templateTasksMax: 12,
  templateMilestonesMax: 8,
  email: 200,
} as const;

export const GENERATED_ASSETS = {
  signinBackdrop: '/src/assets/images/worksphere_signin_backdrop_1797933241636.jpg',
  avatarAlex: '/src/assets/images/avatar_lead_alex_1797933242171.jpg',
  avatarMaya: '/src/assets/images/avatar_eng_maya_1797933242494.jpg',
  avatarLiam: '/src/assets/images/avatar_design_liam_1797933244318.jpg',
  avatarElena: '/src/assets/images/avatar_client_elena_1797933243824.jpg',
} as const;

export interface UserWorkspaceLink {
  workspaceId: string;
  workspaceName: string;
  role: Role;
  joinedAt?: Timestamp | null;
}

export interface Workspace {
  workspaceId: string;
  name: string;
  description: string;
  industry: string;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface WorkspaceMember {
  memberId: string;
  workspaceId: string;
  userId: string;
  displayName: string;
  photoURL: string;
  role: Role;
  title: string;
  department: string;
  weeklyCapacityHours: number;
  status: 'active' | 'invited';
  joinedAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface WorkspaceInvite {
  inviteId: string;
  workspaceId: string;
  email: string;
  role: Exclude<Role, 'owner'>;
  invitedBy: string;
  status: 'pending' | 'accepted' | 'revoked';
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Project {
  projectId: string;
  workspaceId: string;
  name: string;
  code: string;
  description: string;
  status: ProjectStatus;
  health: ProjectHealth;
  clientName: string;
  clientVisible: boolean;
  ownerId: string;
  ownerName: string;
  startDate: string;
  dueDate: string;
  budgetHours: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Task {
  taskId: string;
  workspaceId: string;
  projectId: string;
  code: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string;
  assigneeName: string;
  creatorId: string;
  startDate: string;
  dueDate: string;
  estimatedHours: number;
  clientVisible: boolean;
  tags: string[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Milestone {
  milestoneId: string;
  workspaceId: string;
  projectId: string;
  title: string;
  description: string;
  dueDate: string;
  status: MilestoneStatus;
  clientVisible: boolean;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ProjectDocument {
  documentId: string;
  workspaceId: string;
  projectId: string;
  title: string;
  category: DocCategory;
  content: string;
  externalUrl: string;
  authorId: string;
  authorName: string;
  clientVisible: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Message {
  messageId: string;
  workspaceId: string;
  projectId: string;
  taskId: string;
  authorId: string;
  authorName: string;
  authorRole: Role;
  body: string;
  clientVisible: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Activity {
  activityId: string;
  workspaceId: string;
  projectId: string;
  actorId: string;
  actorName: string;
  action: string;
  targetType: TargetType;
  targetTitle: string;
  createdAt?: Timestamp | null;
}

export interface NotificationItem {
  notificationId: string;
  workspaceId: string;
  recipientId: string;
  actorName: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  linkView: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ProjectTemplate {
  templateId: string;
  workspaceId: string;
  name: string;
  category: string;
  description: string;
  defaultDurationDays: number;
  taskCount: number;
  milestoneCount: number;
  taskTitles: string[];
  milestoneTitles: string[];
  creatorId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

// Label & Style Maps (paired text + subtle semantic color — never hue-only!)
export const ROLE_LABELS: Record<Role, string> = {
  owner: 'Owner',
  admin: 'Admin',
  manager: 'Manager',
  member: 'Member',
  client: 'Client',
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  on_hold: 'On Hold',
  completed: 'Completed',
};

export const PROJECT_HEALTH_META: Record<ProjectHealth, { label: string; textClass: string }> = {
  on_track: { label: 'On Track', textClass: 'text-emerald-700 dark:text-emerald-400' },
  at_risk: { label: 'At Risk', textClass: 'text-amber-700 dark:text-amber-400' },
  off_track: { label: 'Off Track', textClass: 'text-red-700 dark:text-red-400' },
};

export const TASK_STATUS_META: Record<TaskStatus, { label: string; textClass: string; barColor: string }> = {
  todo: { label: 'To Do', textClass: 'text-slate-600 dark:text-slate-300', barColor: '#64748B' },
  in_progress: { label: 'In Progress', textClass: 'text-blue-700 dark:text-blue-400', barColor: '#2563EB' },
  in_review: { label: 'In Review', textClass: 'text-amber-700 dark:text-amber-400', barColor: '#D97706' },
  done: { label: 'Done', textClass: 'text-emerald-700 dark:text-emerald-400', barColor: '#16A34A' },
};

export const TASK_PRIORITY_META: Record<TaskPriority, { label: string; textClass: string; color: string }> = {
  low: { label: 'Low', textClass: 'text-slate-500 dark:text-slate-400', color: '#94A3B8' },
  medium: { label: 'Medium', textClass: 'text-blue-700 dark:text-blue-400', color: '#3B82F6' },
  high: { label: 'High', textClass: 'text-amber-700 dark:text-amber-400', color: '#D97706' },
  urgent: { label: 'Urgent', textClass: 'text-red-700 dark:text-red-400', color: '#DC2626' },
};

export const MILESTONE_STATUS_META: Record<MilestoneStatus, { label: string; textClass: string }> = {
  planned: { label: 'Planned', textClass: 'text-slate-600 dark:text-slate-300' },
  in_progress: { label: 'In Progress', textClass: 'text-blue-700 dark:text-blue-400' },
  completed: { label: 'Completed', textClass: 'text-emerald-700 dark:text-emerald-400' },
  delayed: { label: 'Delayed', textClass: 'text-red-700 dark:text-red-400' },
};

export const DOC_CATEGORY_LABELS: Record<DocCategory, string> = {
  brief: 'Brief',
  spec: 'Specification',
  contract: 'Contract',
  meeting_notes: 'Meeting Notes',
  resource: 'Resource',
};

export function createSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

export function sanitizeProjectCode(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  return cleaned.length >= 2 ? cleaned : 'PRJ';
}

export function sanitizeStr(raw: string, maxLen: number): string {
  return raw.trim().slice(0, maxLen);
}

export function sanitizeUrl(raw: string): string {
  const trimmed = raw.trim().slice(0, FIELD_LIMITS.url);
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/src/assets/images/')
  ) {
    return trimmed;
  }
  return '';
}

export function todayIso(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateShort(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatDateFull(isoDate: string): string {
  if (!isoDate) return 'Unscheduled';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatRelativeTime(ts?: Timestamp | null): string {
  if (!ts) return 'Just now';
  const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date();
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function isTaskOverdue(task: Task): boolean {
  if (task.status === 'done' || !task.dueDate) return false;
  return task.dueDate < todayIso();
}

export function computeProjectProgress(tasks: Task[], projectId: string): number {
  const projectTasks = tasks.filter((t) => t.projectId === projectId);
  if (projectTasks.length === 0) return 0;
  const doneCount = projectTasks.filter((t) => t.status === 'done').length;
  return Math.round((doneCount / projectTasks.length) * 100);
}

export function canManageProjects(role?: Role): boolean {
  return role === 'owner' || role === 'admin' || role === 'manager';
}

export function canManageAdmin(role?: Role): boolean {
  return role === 'owner' || role === 'admin';
}

export function isInternalRole(role?: Role): boolean {
  return role === 'owner' || role === 'admin' || role === 'manager' || role === 'member';
}

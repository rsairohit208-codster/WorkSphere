import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  ExternalLink,
  FileText,
  Flag,
  GanttChart,
  Kanban,
  List,
  MessageSquare,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DOC_CATEGORY_LABELS,
  formatDateFull,
  formatDateShort,
  formatRelativeTime,
  isTaskOverdue,
  MILESTONE_STATUS_META,
  PROJECT_HEALTH_META,
  PROJECT_STATUS_LABELS,
  ROLE_LABELS,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  type DocCategory,
  type Message,
  type Milestone,
  type MilestoneStatus,
  type Project,
  type ProjectDocument,
  type ProjectHealth,
  type ProjectStatus,
  type ProjectTab,
  type Role,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type WorkspaceMember,
} from '../types';
import { Avatar } from './Avatar';

interface ProjectDetailViewProps {
  workspaceId: string;
  project: Project;
  tasks: Task[];
  milestones: Milestone[];
  documents: ProjectDocument[];
  members: WorkspaceMember[];
  currentUserId: string;
  currentUserName: string;
  currentRole: Role;
  isClientMode: boolean;
  canManageProject: boolean;
  searchQuery: string;
  onBack: () => void;
  onUpdateProject: (updates: Partial<{ status: ProjectStatus; health: ProjectHealth; clientVisible: boolean }>) => void;
  onOpenNewTask: (defaultStatus?: TaskStatus, defaultDueDate?: string) => void;
  onSelectTask: (task: Task) => void;
  onMoveTaskStatus: (task: Task, status: TaskStatus) => void;
  onOpenNewMilestone: () => void;
  onUpdateMilestoneStatus: (ms: Milestone, status: MilestoneStatus) => void;
  onDeleteMilestone: (msId: string) => void;
  onOpenNewDocument: () => void;
  onDeleteDocument: (docId: string) => void;
  onPostMessage: (body: string, clientVisible: boolean) => Promise<void>;
  onDeleteMessage: (msgId: string) => void;
}

const KANBAN_COLS: TaskStatus[] = ['todo', 'in_progress', 'in_review', 'done'];

export function ProjectDetailView({
  workspaceId,
  project,
  tasks,
  milestones,
  documents,
  members,
  currentUserId,
  currentRole,
  isClientMode,
  canManageProject,
  searchQuery,
  onBack,
  onUpdateProject,
  onOpenNewTask,
  onSelectTask,
  onMoveTaskStatus,
  onOpenNewMilestone,
  onUpdateMilestoneStatus,
  onDeleteMilestone,
  onOpenNewDocument,
  onDeleteDocument,
  onPostMessage,
  onDeleteMessage,
}: ProjectDetailViewProps) {
  const [activeTab, setActiveTab] = useState<ProjectTab>('board');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<ProjectDocument | null>(null);

  // Calendar month state
  const [calDate, setCalDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // Real-time project messages (bounded onSnapshot)
  const [messages, setMessages] = useState<Message[]>([]);
  const [msgInput, setMsgInput] = useState('');
  const [msgClientVisible, setMsgClientVisible] = useState(true);
  const [sendingMsg, setSendingMsg] = useState(false);

  useEffect(() => {
    if (activeTab !== 'discussion') return;
    const path = `workspaces/${workspaceId}/messages`;
    const baseConstraints = [
      where('projectId', '==', project.projectId),
      ...(currentRole === 'client' ? [where('clientVisible', '==', true)] : []),
      limit(50),
    ];
    const q = query(collection(db, path), ...baseConstraints);
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as Message)
          .filter((m) => !m.taskId);
        list.sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
        setMessages(isClientMode ? list.filter((m) => m.clientVisible) : list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [activeTab, workspaceId, project.projectId, currentRole, isClientMode]);

  const memberMap = useMemo(() => new Map(members.map((m) => [m.memberId, m])), [members]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (t.projectId !== project.projectId) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (assigneeFilter !== 'all' && t.assigneeId !== assigneeFilter) return false;
      if (q) {
        return (
          t.title.toLowerCase().includes(q) ||
          t.code.toLowerCase().includes(q) ||
          t.assigneeName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tasks, project.projectId, priorityFilter, assigneeFilter, searchQuery]);

  const projectMilestones = useMemo(
    () =>
      milestones
        .filter((m) => m.projectId === project.projectId)
        .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999')),
    [milestones, project.projectId]
  );

  const projectDocs = useMemo(
    () => documents.filter((d) => d.projectId === project.projectId),
    [documents, project.projectId]
  );

  const doneCount = tasks.filter((t) => t.projectId === project.projectId && t.status === 'done').length;
  const totalCount = tasks.filter((t) => t.projectId === project.projectId).length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const tabs: { id: ProjectTab; label: string; icon: typeof Kanban; count?: number }[] = [
    { id: 'board', label: 'Board', icon: Kanban },
    { id: 'list', label: 'List', icon: List, count: filteredTasks.length },
    { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
    { id: 'timeline', label: 'Timeline', icon: GanttChart },
    { id: 'milestones', label: 'Milestones', icon: Flag, count: projectMilestones.length },
    { id: 'documents', label: 'Documents', icon: FileText, count: projectDocs.length },
    { id: 'discussion', label: 'Discussion', icon: MessageSquare },
  ];

  // Calendar grid helper
  const calendarCells = useMemo(() => {
    const year = calDate.getFullYear();
    const month = calDate.getMonth();
    const firstDayIdx = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { iso: string; day: number | null }[] = [];
    for (let i = 0; i < firstDayIdx; i++) cells.push({ iso: `pad-${i}`, day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, day: d });
    }
    return cells;
  }, [calDate]);

  // Timeline span helper
  const timelineMeta = useMemo(() => {
    const dates: number[] = [];
    if (project.startDate) dates.push(new Date(project.startDate + 'T12:00:00').getTime());
    if (project.dueDate) dates.push(new Date(project.dueDate + 'T12:00:00').getTime());
    filteredTasks.forEach((t) => {
      if (t.startDate) dates.push(new Date(t.startDate + 'T12:00:00').getTime());
      if (t.dueDate) dates.push(new Date(t.dueDate + 'T12:00:00').getTime());
    });
    projectMilestones.forEach((m) => {
      if (m.dueDate) dates.push(new Date(m.dueDate + 'T12:00:00').getTime());
    });
    const now = Date.now();
    const minTs = dates.length > 0 ? Math.min(...dates, now - 7 * 86400000) : now - 14 * 86400000;
    const maxTs = dates.length > 0 ? Math.max(...dates, now + 21 * 86400000) : now + 28 * 86400000;
    const totalMs = Math.max(14 * 86400000, maxTs - minTs);
    const weeks = Math.max(4, Math.min(10, Math.ceil(totalMs / (7 * 86400000))));
    const ticks = Array.from({ length: weeks }, (_, idx) => {
      const d = new Date(minTs + (idx * totalMs) / weeks);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    });
    const todayPct = Math.max(0, Math.min(100, ((now - minTs) / totalMs) * 100));
    return { minTs, totalMs, ticks, todayPct };
  }, [project.startDate, project.dueDate, filteredTasks, projectMilestones]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = msgInput.trim();
    if (!trimmed) return;
    setSendingMsg(true);
    try {
      await onPostMessage(trimmed, isClientMode ? true : msgClientVisible);
      setMsgInput('');
    } finally {
      setSendingMsg(false);
    }
  };

  const healthMeta = PROJECT_HEALTH_META[project.health];

  return (
    <div className="space-y-6">
      {/* Project Header */}
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Projects
        </button>

        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              <span className="font-mono font-medium">{project.code}</span>
              <span aria-hidden="true">·</span>
              <span>{project.clientName || 'Internal'}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDateShort(project.startDate)} – {formatDateShort(project.dueDate)}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-medium ${healthMeta.textClass}`}>{healthMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{progressPct}% complete</span>
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {project.name}
            </h1>
            {project.description && (
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-3xl leading-relaxed">
                {project.description}
              </p>
            )}
          </div>

          {!isClientMode && canManageProject && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <select
                aria-label="Project status"
                value={project.status}
                onChange={(e) => onUpdateProject({ status: e.target.value as ProjectStatus })}
                className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {Object.entries(PROJECT_STATUS_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </select>

              <select
                aria-label="Project health"
                value={project.health}
                onChange={(e) => onUpdateProject({ health: e.target.value as ProjectHealth })}
                className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {Object.entries(PROJECT_HEALTH_META).map(([k, m]) => (
                  <option key={k} value={k}>{m.label}</option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => onUpdateProject({ clientVisible: !project.clientVisible })}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  project.clientVisible
                    ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-400'
                }`}
              >
                {project.clientVisible ? 'Client Shared' : 'Internal Only'}
              </button>
            </div>
          )}
        </div>

        {/* Tab Bar + Task Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#1E40AF] dark:border-[#3B82F6] text-[#1E40AF] dark:text-[#60A5FA]'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span className="font-mono text-[11px] tabular-nums text-slate-400">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {(activeTab === 'board' || activeTab === 'list' || activeTab === 'calendar' || activeTab === 'timeline') && (
            <div className="flex items-center gap-2 pb-2 md:pb-1 shrink-0">
              <select
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
                className="px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300"
              >
                <option value="all">All priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <select
                aria-label="Filter by assignee"
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 max-w-[140px]"
              >
                <option value="all">All members</option>
                {members.map((m) => (
                  <option key={m.memberId} value={m.memberId}>{m.displayName}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* BOARD VIEW (Kanban with Drag & Drop) */}
      {activeTab === 'board' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {KANBAN_COLS.map((colStatus) => {
            const colTasks = filteredTasks.filter((t) => t.status === colStatus);
            const meta = TASK_STATUS_META[colStatus];
            const isOver = dragOverCol === colStatus;
            return (
              <div
                key={colStatus}
                onDragOver={(e) => {
                  if (isClientMode) return;
                  e.preventDefault();
                  setDragOverCol(colStatus);
                }}
                onDragLeave={() => setDragOverCol((cur) => (cur === colStatus ? null : cur))}
                onDrop={(e) => {
                  if (isClientMode) return;
                  e.preventDefault();
                  setDragOverCol(null);
                  const id = draggedTaskId || e.dataTransfer.getData('text/plain');
                  const target = tasks.find((t) => t.taskId === id);
                  if (target && target.status !== colStatus) {
                    onMoveTaskStatus(target, colStatus);
                  }
                  setDraggedTaskId(null);
                }}
                className={`rounded-xl border p-3 min-h-[260px] transition-colors ${
                  isOver
                    ? 'border-[#1E40AF] dark:border-[#3B82F6] bg-[#1E40AF]/[0.04]'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center justify-between px-1 mb-3">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-semibold ${meta.textClass}`}>{meta.label}</span>
                    <span className="font-mono text-xs tabular-nums text-slate-400">{colTasks.length}</span>
                  </div>
                  {!isClientMode && (
                    <button
                      type="button"
                      onClick={() => onOpenNewTask(colStatus)}
                      aria-label={`Add task to ${meta.label}`}
                      className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {colTasks.map((t) => {
                    const pr = TASK_PRIORITY_META[t.priority];
                    const assignee = memberMap.get(t.assigneeId);
                    const overdue = isTaskOverdue(t);
                    return (
                      <div
                        key={t.taskId}
                        draggable={!isClientMode}
                        onDragStart={(e) => {
                          setDraggedTaskId(t.taskId);
                          e.dataTransfer.setData('text/plain', t.taskId);
                        }}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverCol(null);
                        }}
                        onClick={() => onSelectTask(t)}
                        className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg p-3.5 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
                          <span className="font-mono">{t.code}</span>
                          <span className={`font-medium ${pr.textClass}`}>{pr.label}</span>
                        </div>
                        <div className="text-[13.5px] font-medium text-slate-900 dark:text-slate-100 leading-snug mb-3">
                          {t.title}
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {assignee && <Avatar name={assignee.displayName} src={assignee.photoURL} size="xs" />}
                            <span className="truncate">{t.assigneeName || 'Unassigned'}</span>
                          </div>
                          <span className={`font-mono tabular-nums shrink-0 ${overdue ? 'text-red-700 dark:text-red-400 font-medium' : ''}`}>
                            {formatDateShort(t.dueDate)}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {colTasks.length === 0 && (
                    <div className="py-8 text-center text-xs text-slate-400">
                      {isClientMode ? 'No deliverables here' : 'Drop tasks here'}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LIST VIEW (High-Density Table) */}
      {activeTab === 'list' && (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-5 pr-2 w-24">Key</th>
                  <th className="py-2.5 px-3">Task</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Assignee</th>
                  <th className="py-2.5 px-3 text-right">Est. Hrs</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                      No tasks match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((t) => {
                    const pr = TASK_PRIORITY_META[t.priority];
                    const st = TASK_STATUS_META[t.status];
                    const assignee = memberMap.get(t.assigneeId);
                    const overdue = isTaskOverdue(t);
                    return (
                      <tr
                        key={t.taskId}
                        className="h-11 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="pl-5 pr-2 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {t.code}
                        </td>
                        <td className="px-3 max-w-xs">
                          <button
                            type="button"
                            onClick={() => onSelectTask(t)}
                            className="text-left font-medium text-slate-900 dark:text-slate-100 hover:text-[#1E40AF] dark:hover:text-[#60A5FA] truncate block w-full cursor-pointer"
                          >
                            {t.title}
                          </button>
                        </td>
                        <td className="px-3 whitespace-nowrap">
                          {!isClientMode ? (
                            <select
                              aria-label={`Status for ${t.title}`}
                              value={t.status}
                              onChange={(e) => onMoveTaskStatus(t, e.target.value as TaskStatus)}
                              className={`text-xs font-medium bg-transparent cursor-pointer ${st.textClass}`}
                            >
                              {KANBAN_COLS.map((s) => (
                                <option key={s} value={s} className="text-slate-900 bg-white">
                                  {TASK_STATUS_META[s].label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className={`text-xs font-medium ${st.textClass}`}>{st.label}</span>
                          )}
                        </td>
                        <td className="px-3 whitespace-nowrap">
                          <span className={`text-xs font-medium ${pr.textClass}`}>{pr.label}</span>
                        </td>
                        <td className="px-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                            {assignee && <Avatar name={assignee.displayName} src={assignee.photoURL} size="xs" />}
                            <span>{t.assigneeName || 'Unassigned'}</span>
                          </div>
                        </td>
                        <td className="px-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {t.estimatedHours}h
                        </td>
                        <td className={`pl-3 pr-5 text-right font-mono text-xs tabular-nums whitespace-nowrap ${overdue ? 'text-red-700 dark:text-red-400 font-medium' : 'text-slate-500 dark:text-slate-400'}`}>
                          {formatDateShort(t.dueDate)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CALENDAR VIEW */}
      {activeTab === 'calendar' && (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {calDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCalDate(new Date(calDate.getFullYear(), calDate.getMonth() - 1, 1))}
                aria-label="Previous month"
                className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCalDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}
                className="px-2.5 py-1 text-xs font-medium rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setCalDate(new Date(calDate.getFullYear(), calDate.getMonth() + 1, 1))}
                aria-label="Next month"
                className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-2 px-3">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 auto-rows-[minmax(108px,auto)] divide-x divide-y divide-slate-100 dark:divide-slate-800/80">
            {calendarCells.map((cell) => {
              if (cell.day === null) {
                return <div key={cell.iso} className="bg-slate-50/50 dark:bg-slate-900/30" />;
              }
              const dayTasks = filteredTasks.filter((t) => t.dueDate === cell.iso);
              const dayMilestones = projectMilestones.filter((m) => m.dueDate === cell.iso);
              return (
                <div key={cell.iso} className="p-2 flex flex-col gap-1 group">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                      {cell.day}
                    </span>
                    {!isClientMode && (
                      <button
                        type="button"
                        onClick={() => onOpenNewTask('todo', cell.iso)}
                        aria-label={`Add task due ${cell.iso}`}
                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-slate-400 hover:text-[#1E40AF] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  {dayMilestones.map((ms) => (
                    <div
                      key={ms.milestoneId}
                      className="text-[11px] font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-1.5 py-0.5 rounded truncate"
                    >
                      Milestone: {ms.title}
                    </div>
                  ))}
                  {dayTasks.map((t) => (
                    <button
                      key={t.taskId}
                      type="button"
                      onClick={() => onSelectTask(t)}
                      className="text-left text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-[#1E40AF]/10 text-slate-800 dark:text-slate-200 truncate cursor-pointer"
                    >
                      {t.title}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TIMELINE VIEW (Horizontal Gantt) */}
      {activeTab === 'timeline' && (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[780px]">
              {/* Header row */}
              <div className="grid grid-cols-12 border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <div className="col-span-4 px-5 py-3 border-r border-slate-200 dark:border-slate-800">
                  Deliverable / Milestone
                </div>
                <div className="col-span-8 flex items-center justify-between px-4 py-3 font-mono tabular-nums">
                  {timelineMeta.ticks.map((tick, idx) => (
                    <span key={`${tick}-${idx}`}>{tick}</span>
                  ))}
                </div>
              </div>

              {/* Tasks & Milestones rows */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 relative">
                {filteredTasks.map((t) => {
                  const s = t.startDate ? new Date(t.startDate + 'T12:00:00').getTime() : timelineMeta.minTs;
                  const e = t.dueDate ? new Date(t.dueDate + 'T12:00:00').getTime() : s + 5 * 86400000;
                  const leftPct = Math.max(0, Math.min(96, ((s - timelineMeta.minTs) / timelineMeta.totalMs) * 100));
                  const widthPct = Math.max(4, Math.min(100 - leftPct, ((Math.max(e, s + 86400000) - s) / timelineMeta.totalMs) * 100));
                  return (
                    <div key={t.taskId} className="grid grid-cols-12 items-center h-12 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                      <button
                        type="button"
                        onClick={() => onSelectTask(t)}
                        className="col-span-4 px-5 py-2 text-left border-r border-slate-200 dark:border-slate-800 min-w-0 cursor-pointer"
                      >
                        <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">{t.title}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{t.code} · {t.assigneeName || 'Unassigned'}</div>
                      </button>
                      <div className="col-span-8 relative h-full px-4 flex items-center">
                        <div
                          className="absolute top-0 bottom-0 w-px bg-red-400/60 pointer-events-none"
                          style={{ left: `${timelineMeta.todayPct}%` }}
                          aria-hidden="true"
                        />
                        <button
                          type="button"
                          onClick={() => onSelectTask(t)}
                          title={`${t.title} (${formatDateShort(t.startDate)} – ${formatDateShort(t.dueDate)})`}
                          className="absolute h-6 rounded-md px-2 text-[11px] font-medium text-white truncate cursor-pointer flex items-center"
                          style={{
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                            backgroundColor: TASK_STATUS_META[t.status].barColor,
                          }}
                        >
                          {TASK_STATUS_META[t.status].label}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {projectMilestones.map((ms) => {
                  const dt = ms.dueDate ? new Date(ms.dueDate + 'T12:00:00').getTime() : timelineMeta.minTs;
                  const leftPct = Math.max(2, Math.min(96, ((dt - timelineMeta.minTs) / timelineMeta.totalMs) * 100));
                  return (
                    <div key={ms.milestoneId} className="grid grid-cols-12 items-center h-11 bg-amber-50/30 dark:bg-amber-950/10">
                      <div className="col-span-4 px-5 border-r border-slate-200 dark:border-slate-800 min-w-0">
                        <div className="text-xs font-semibold text-amber-800 dark:text-amber-300 truncate">{ms.title}</div>
                        <div className="text-[11px] text-slate-400 font-mono">Milestone · {formatDateShort(ms.dueDate)}</div>
                      </div>
                      <div className="col-span-8 relative h-full px-4 flex items-center">
                        <div
                          className="absolute w-3.5 h-3.5 rotate-45 bg-amber-600 border-2 border-white dark:border-[#111827]"
                          style={{ left: `${leftPct}%` }}
                          title={`${ms.title} (${formatDateFull(ms.dueDate)})`}
                        />
                      </div>
                    </div>
                  );
                })}

                {filteredTasks.length === 0 && projectMilestones.length === 0 && (
                  <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                    Add tasks or milestones with dates to populate the project timeline.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MILESTONES VIEW */}
      {activeTab === 'milestones' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Track key checkpoints, approval gates, and target delivery dates.
            </p>
            {!isClientMode && (
              <button
                type="button"
                onClick={onOpenNewMilestone}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Milestone
              </button>
            )}
          </div>

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800/80">
            {projectMilestones.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                No milestones created for this project yet.
              </div>
            ) : (
              projectMilestones.map((ms) => {
                const meta = MILESTONE_STATUS_META[ms.status];
                return (
                  <div key={ms.milestoneId} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      {!isClientMode ? (
                        <button
                          type="button"
                          onClick={() => onUpdateMilestoneStatus(ms, ms.status === 'completed' ? 'in_progress' : 'completed')}
                          aria-label={`Toggle milestone ${ms.title}`}
                          className="mt-0.5 text-slate-400 hover:text-emerald-600 cursor-pointer shrink-0"
                        >
                          {ms.status === 'completed' ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>
                      ) : (
                        <Flag className="w-4 h-4 mt-1 text-amber-600 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {ms.title}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                          {ms.description || 'No milestone criteria added.'}
                        </p>
                        <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <span className={`font-medium ${meta.textClass}`}>{meta.label}</span>
                          <span aria-hidden="true">·</span>
                          <span>{ms.clientVisible ? 'Visible to client' : 'Internal only'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 pl-8 sm:pl-0">
                      <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        {formatDateFull(ms.dueDate)}
                      </span>
                      {!isClientMode && canManageProject && (
                        <>
                          <select
                            aria-label={`Milestone status for ${ms.title}`}
                            value={ms.status}
                            onChange={(e) => onUpdateMilestoneStatus(ms, e.target.value as MilestoneStatus)}
                            className="text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-slate-700 dark:text-slate-300"
                          >
                            {Object.entries(MILESTONE_STATUS_META).map(([k, v]) => (
                              <option key={k} value={k}>{v.label}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => onDeleteMilestone(ms.milestoneId)}
                            aria-label={`Delete milestone ${ms.title}`}
                            className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* DOCUMENTS VIEW */}
      {activeTab === 'documents' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Central repository for project briefs, specifications, contracts, and shared reference links.
            </p>
            {!isClientMode && (
              <button
                type="button"
                onClick={onOpenNewDocument}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Document
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
              {projectDocs.length === 0 ? (
                <div className="py-12 px-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  No documents shared in this project yet.
                </div>
              ) : (
                projectDocs.map((d) => {
                  const selected = selectedDoc?.documentId === d.documentId;
                  return (
                    <div
                      key={d.documentId}
                      onClick={() => setSelectedDoc(d)}
                      className={`p-4 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#1E40AF]/[0.06] dark:bg-[#3B82F6]/10'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {d.title}
                          </div>
                          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <span>{DOC_CATEGORY_LABELS[d.category as DocCategory]}</span>
                            <span aria-hidden="true">·</span>
                            <span>{d.authorName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{d.clientVisible ? 'Shared' : 'Internal'}</span>
                          </div>
                        </div>
                        {!isClientMode && (canManageProject || d.authorId === currentUserId) && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteDocument(d.documentId);
                              if (selectedDoc?.documentId === d.documentId) setSelectedDoc(null);
                            }}
                            aria-label={`Delete ${d.title}`}
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 min-h-[260px]">
              {selectedDoc ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                        {DOC_CATEGORY_LABELS[selectedDoc.category]} · Updated {formatRelativeTime(selectedDoc.updatedAt)} by {selectedDoc.authorName}
                      </div>
                      <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {selectedDoc.title}
                      </h3>
                    </div>
                    {selectedDoc.externalUrl && (
                      <a
                        href={selectedDoc.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#1E40AF] dark:text-[#60A5FA] hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open link
                      </a>
                    )}
                  </div>
                  <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap max-w-[68ch]">
                    {selectedDoc.content || 'No notes provided for this document.'}
                  </div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  Select a document on the left to read its contents.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* DISCUSSION VIEW (Real-time onSnapshot chat) */}
      {activeTab === 'discussion' && (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col max-h-[620px]">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Project discussion
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time thread for team updates and client feedback.
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {messages.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                Start the conversation with your team or client stakeholders below.
              </div>
            ) : (
              messages.map((msg) => {
                const author = memberMap.get(msg.authorId);
                return (
                  <div key={msg.messageId} className="flex items-start gap-3 group">
                    <Avatar name={msg.authorName} src={author?.photoURL} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs flex items-center gap-1.5">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {msg.authorName}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-500 dark:text-slate-400">{ROLE_LABELS[msg.authorRole]}</span>
                          {!msg.clientVisible && (
                            <>
                              <span className="text-slate-400">·</span>
                              <span className="text-amber-700 dark:text-amber-400 font-medium">Internal note</span>
                            </>
                          )}
                          <span className="text-slate-400">·</span>
                          <span className="font-mono text-[11px] tabular-nums text-slate-400">
                            {formatRelativeTime(msg.createdAt)}
                          </span>
                        </div>
                        {(msg.authorId === currentUserId || (!isClientMode && canManageProject)) && (
                          <button
                            type="button"
                            onClick={() => onDeleteMessage(msg.messageId)}
                            aria-label="Delete message"
                            className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {msg.body}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSendMessage} className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2.5">
            <textarea
              rows={2}
              maxLength={2000}
              value={msgInput}
              onChange={(e) => setMsgInput(e.target.value)}
              placeholder="Write a project update or question..."
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/25 resize-none"
            />
            <div className="flex items-center justify-between gap-3">
              {!isClientMode ? (
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={msgClientVisible}
                    onChange={(e) => setMsgClientVisible(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Visible to client
                </label>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">Shared with project team</span>
              )}
              <button
                type="submit"
                disabled={sendingMsg || !msgInput.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {sendingMsg ? 'Sending...' : 'Post update'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

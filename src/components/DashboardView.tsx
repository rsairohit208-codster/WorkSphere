import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import {
  computeProjectProgress,
  formatDateShort,
  formatRelativeTime,
  isTaskOverdue,
  MILESTONE_STATUS_META,
  PROJECT_HEALTH_META,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  type Activity,
  type Milestone,
  type Project,
  type Task,
  type TaskStatus,
  type WorkspaceMember,
} from '../types';
import { Avatar } from './Avatar';

interface DashboardViewProps {
  projects: Project[];
  tasks: Task[];
  milestones: Milestone[];
  activities: Activity[];
  members: WorkspaceMember[];
  currentUserId: string;
  isClientMode: boolean;
  onSelectProject: (projectId: string) => void;
  onSelectTask: (task: Task) => void;
  onToggleTaskDone: (task: Task) => void;
  onViewAllProjects: () => void;
  onCreateProject: () => void;
}

export function DashboardView({
  projects,
  tasks,
  milestones,
  activities,
  members,
  currentUserId,
  isClientMode,
  onSelectProject,
  onSelectTask,
  onToggleTaskDone,
  onViewAllProjects,
  onCreateProject,
}: DashboardViewProps) {
  const activeProjects = projects.filter((p) => p.status === 'active' || p.status === 'planning');
  const openTasks = tasks.filter((t) => t.status !== 'done');
  const doneTasks = tasks.filter((t) => t.status === 'done');
  const overdueTasks = tasks.filter((t) => isTaskOverdue(t));
  const completionPct = tasks.length > 0 ? Math.round((doneTasks.length / tasks.length) * 100) : 0;

  const statusData: { name: string; count: number; color: string }[] = (
    ['todo', 'in_progress', 'in_review', 'done'] as TaskStatus[]
  ).map((st) => ({
    name: TASK_STATUS_META[st].label,
    count: tasks.filter((t) => t.status === st).length,
    color: TASK_STATUS_META[st].barColor,
  }));

  const projectProgressData = projects.slice(0, 6).map((p) => ({
    name: p.code,
    fullName: p.name,
    progress: computeProjectProgress(tasks, p.projectId),
  }));

  const projectMap = new Map(projects.map((p) => [p.projectId, p]));
  const memberMap = new Map(members.map((m) => [m.memberId, m]));

  const upcomingTasks = [...openTasks]
    .sort((a, b) => {
      const aMine = a.assigneeId === currentUserId ? 0 : 1;
      const bMine = b.assigneeId === currentUserId ? 0 : 1;
      if (aMine !== bMine) return aMine - bMine;
      return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
    })
    .slice(0, 6);

  const upcomingMilestones = [...milestones]
    .filter((m) => m.status !== 'completed')
    .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
    .slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {isClientMode ? 'Client Overview' : 'Workspace Dashboard'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {isClientMode
              ? 'Live visibility into shared project progress, deliverables, and upcoming phase milestones.'
              : 'Portfolio health, active deliverables, upcoming milestones, and recent team activity.'}
          </p>
        </div>
        {!isClientMode && (
          <button
            type="button"
            onClick={onViewAllProjects}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E40AF] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View all projects</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* KPI Strip: Flat single-level hairline container */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-5 lg:p-6">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Active projects</div>
          <div className="mt-2 font-mono text-2xl lg:text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {activeProjects.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {projects.length} total in workspace
          </div>
        </div>
        <div className="p-5 lg:p-6 border-l border-slate-200 dark:border-slate-800 lg:border-l-0">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Open tasks</div>
          <div className="mt-2 font-mono text-2xl lg:text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {openTasks.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {tasks.filter((t) => t.status === 'in_review').length} awaiting review
          </div>
        </div>
        <div className="p-5 lg:p-6">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Completion rate</div>
          <div className="mt-2 font-mono text-2xl lg:text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {completionPct}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {doneTasks.length} of {tasks.length} tasks done
          </div>
        </div>
        <div className="p-5 lg:p-6 border-l border-slate-200 dark:border-slate-800 lg:border-l-0">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Overdue items</div>
          <div
            className={`mt-2 font-mono text-2xl lg:text-3xl font-semibold tabular-nums ${
              overdueTasks.length > 0
                ? 'text-red-700 dark:text-red-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {overdueTasks.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {overdueTasks.length > 0 ? 'Needs attention' : 'All on schedule'}
          </div>
        </div>
      </section>

      {/* Analytics Row */}
      {projects.length > 0 && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Tasks by workflow stage
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {tasks.length} total
              </span>
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={52}>
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Completion by project
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">% done</span>
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={projectProgressData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={48} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val) => [`${val}%`, 'Complete']}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="progress" fill="#1E40AF" radius={[0, 6, 6, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      )}

      {/* Project Health Table + Upcoming Milestones */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Active projects
            </h2>
            {!isClientMode && (
              <button
                type="button"
                onClick={onCreateProject}
                className="text-xs font-medium text-[#1E40AF] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                New project
              </button>
            )}
          </div>

          {projects.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                No projects yet. Create your first project to unlock boards, timelines, and reporting.
              </p>
              {!isClientMode && (
                <button
                  type="button"
                  onClick={onCreateProject}
                  className="px-4 py-2 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer"
                >
                  Create First Project
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pl-6 pr-3">Project</th>
                    <th className="py-2.5 px-3">Health</th>
                    <th className="py-2.5 px-3 w-36">Progress</th>
                    <th className="py-2.5 px-3">Owner</th>
                    <th className="py-2.5 pl-3 pr-6 text-right">Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                  {projects.slice(0, 6).map((p) => {
                    const pct = computeProjectProgress(tasks, p.projectId);
                    const health = PROJECT_HEALTH_META[p.health];
                    return (
                      <tr
                        key={p.projectId}
                        onClick={() => onSelectProject(p.projectId)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                      >
                        <td className="py-3 pl-6 pr-3">
                          <div className="font-medium text-slate-900 dark:text-slate-100">{p.name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            <span className="font-mono">{p.code}</span> · {p.clientName || 'Internal'}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`text-xs font-medium ${health.textClass}`}>{health.label}</span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#1E40AF] dark:bg-[#3B82F6]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 w-9 text-right">
                              {pct}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="text-xs text-slate-600 dark:text-slate-300">{p.ownerName}</span>
                        </td>
                        <td className="py-3 pl-3 pr-6 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {formatDateShort(p.dueDate)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Upcoming milestones
            </h2>
          </div>
          {upcomingMilestones.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No pending milestones scheduled.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {upcomingMilestones.map((ms) => {
                const prj = projectMap.get(ms.projectId);
                const meta = MILESTONE_STATUS_META[ms.status];
                return (
                  <button
                    key={ms.milestoneId}
                    type="button"
                    onClick={() => onSelectProject(ms.projectId)}
                    className="w-full text-left px-6 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug">
                        {ms.title}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {formatDateShort(ms.dueDate)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{prj?.name || 'Project'}</span>
                      <span aria-hidden="true">·</span>
                      <span className={meta.textClass}>{meta.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Priority Tasks + Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`${isClientMode ? 'lg:col-span-12' : 'lg:col-span-7'} bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden`}>
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isClientMode ? 'Shared deliverables' : 'Priority focus tasks'}
            </h2>
          </div>
          {upcomingTasks.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              All caught up — no open tasks remaining.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {upcomingTasks.map((t) => {
                const assignee = memberMap.get(t.assigneeId);
                const overdue = isTaskOverdue(t);
                const prMeta = TASK_PRIORITY_META[t.priority];
                return (
                  <div
                    key={t.taskId}
                    className="px-6 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {!isClientMode ? (
                        <button
                          type="button"
                          onClick={() => onToggleTaskDone(t)}
                          aria-label={`Mark ${t.title} complete`}
                          className="text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
                        >
                          {t.status === 'done' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Circle className="w-4 h-4" />
                          )}
                        </button>
                      ) : (
                        <span className="font-mono text-[11px] text-slate-400 shrink-0">{t.code}</span>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectTask(t)}
                        className="text-left min-w-0 cursor-pointer"
                      >
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {t.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                          <span className="font-mono">{t.code}</span>
                          <span aria-hidden="true">·</span>
                          <span className={prMeta.textClass}>{prMeta.label}</span>
                          <span aria-hidden="true">·</span>
                          <span>{TASK_STATUS_META[t.status].label}</span>
                        </div>
                      </button>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {assignee && <Avatar name={assignee.displayName} src={assignee.photoURL} size="xs" />}
                      <span
                        className={`font-mono text-xs tabular-nums whitespace-nowrap ${
                          overdue ? 'text-red-700 dark:text-red-400 font-medium' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {formatDateShort(t.dueDate)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {!isClientMode && (
          <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent activity
              </h2>
            </div>
            {activities.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                Activity will populate as your team collaborates.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {activities.slice(0, 7).map((act) => (
                  <div key={act.activityId} className="px-6 py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {act.actorName}
                        </span>{' '}
                        {act.action}{' '}
                        {act.targetTitle && (
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {act.targetTitle}
                          </span>
                        )}
                      </p>
                      <span className="font-mono text-[11px] tabular-nums text-slate-400 shrink-0">
                        {formatRelativeTime(act.createdAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

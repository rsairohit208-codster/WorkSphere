import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { Download } from 'lucide-react';
import {
  computeProjectProgress,
  isTaskOverdue,
  TASK_PRIORITY_META,
  type Milestone,
  type Project,
  type Task,
  type TaskPriority,
  type WorkspaceMember,
} from '../types';
import { exportTasksCsv } from '../services/workspaceService';

interface ReportsViewProps {
  workspaceName: string;
  projects: Project[];
  tasks: Task[];
  milestones: Milestone[];
  members: WorkspaceMember[];
}

export function ReportsView({ workspaceName, projects, tasks, milestones, members }: ReportsViewProps) {
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const overdueCount = tasks.filter((t) => isTaskOverdue(t)).length;
  const totalEstHours = tasks.reduce((acc, t) => acc + (Number(t.estimatedHours) || 0), 0);
  const completedMilestones = milestones.filter((m) => m.status === 'completed').length;

  const priorityData = (['low', 'medium', 'high', 'urgent'] as TaskPriority[]).map((p) => ({
    name: TASK_PRIORITY_META[p].label,
    value: tasks.filter((t) => t.priority === p).length,
    color: TASK_PRIORITY_META[p].color,
  })).filter((d) => d.value > 0);

  const budgetData = projects.slice(0, 8).map((p) => {
    const allocated = tasks
      .filter((t) => t.projectId === p.projectId)
      .reduce((acc, t) => acc + (Number(t.estimatedHours) || 0), 0);
    return {
      name: p.code,
      fullName: p.name,
      Budget: p.budgetHours,
      Scoped: allocated,
    };
  });

  const memberStats = members
    .filter((m) => m.role !== 'client')
    .map((m) => {
      const mTasks = tasks.filter((t) => t.assigneeId === m.memberId);
      const mDone = mTasks.filter((t) => t.status === 'done').length;
      const mHours = mTasks.reduce((acc, t) => acc + (Number(t.estimatedHours) || 0), 0);
      return {
        memberId: m.memberId,
        name: m.displayName,
        total: mTasks.length,
        done: mDone,
        hours: mHours,
        rate: mTasks.length > 0 ? Math.round((mDone / mTasks.length) * 100) : 0,
      };
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Performance Reports
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Operational visibility across delivery velocity, hours scoped, priorities, and team execution.
          </p>
        </div>

        <button
          type="button"
          onClick={() => exportTasksCsv(workspaceName, projects, tasks)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Download CSV
        </button>
      </div>

      {/* Summary metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Tasks completed</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {doneCount} / {tasks.length}
          </div>
        </div>
        <div className="p-5 border-l border-slate-200 dark:border-slate-800 lg:border-l-0">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total scoped hours</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {totalEstHours}h
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Milestones achieved</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {completedMilestones} / {milestones.length}
          </div>
        </div>
        <div className="p-5 border-l border-slate-200 dark:border-slate-800 lg:border-l-0">
          <div className="text-xs text-slate-500 dark:text-slate-400">Overdue tasks</div>
          <div className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${overdueCount > 0 ? 'text-red-700 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
            {overdueCount}
          </div>
        </div>
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-5">
            Budget hours vs. scoped task hours
          </h2>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Budget" fill="#CBD5E1" radius={[4, 4, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Scoped" fill="#1E40AF" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-5">
            Tasks by priority
          </h2>
          <div className="h-[240px] w-full">
            {priorityData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No tasks available to chart.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={priorityData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={58}
                    outerRadius={86}
                    paddingAngle={2}
                  >
                    {priorityData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      {/* Tables: Project Summary + Member Execution */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Project delivery summary
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-6 pr-2 font-medium">Project</th>
                  <th className="py-2.5 px-2 font-medium text-right">Budget</th>
                  <th className="py-2.5 pl-2 pr-6 font-medium text-right">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {projects.map((p) => (
                  <tr key={p.projectId} className="h-10">
                    <td className="pl-6 pr-2 font-medium text-slate-900 dark:text-slate-100">
                      {p.name}
                    </td>
                    <td className="px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {p.budgetHours}h
                    </td>
                    <td className="pl-2 pr-6 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {computeProjectProgress(tasks, p.projectId)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Team completion breakdown
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-6 pr-2 font-medium">Member</th>
                  <th className="py-2.5 px-2 font-medium text-right">Done / Total</th>
                  <th className="py-2.5 px-2 font-medium text-right">Hours</th>
                  <th className="py-2.5 pl-2 pr-6 font-medium text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {memberStats.map((ms) => (
                  <tr key={ms.memberId} className="h-10">
                    <td className="pl-6 pr-2 font-medium text-slate-900 dark:text-slate-100">
                      {ms.name}
                    </td>
                    <td className="px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {ms.done} / {ms.total}
                    </td>
                    <td className="px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {ms.hours}h
                    </td>
                    <td className="pl-2 pr-6 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {ms.rate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

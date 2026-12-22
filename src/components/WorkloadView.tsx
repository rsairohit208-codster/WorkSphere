import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  ROLE_LABELS,
  type Task,
  type WorkspaceMember,
} from '../types';
import { Avatar } from './Avatar';

interface WorkloadViewProps {
  members: WorkspaceMember[];
  tasks: Task[];
  onSelectTask: (task: Task) => void;
}

export function WorkloadView({ members, tasks, onSelectTask }: WorkloadViewProps) {
  const internalMembers = members.filter((m) => m.role !== 'client');

  const workloadRows = internalMembers.map((m) => {
    const memberTasks = tasks.filter((t) => t.assigneeId === m.memberId && t.status !== 'done');
    const allocatedHours = memberTasks.reduce((acc, t) => acc + (Number(t.estimatedHours) || 0), 0);
    const capacity = Math.max(1, Number(m.weeklyCapacityHours) || 40);
    const utilization = Math.round((allocatedHours / capacity) * 100);
    const statusLabel =
      utilization > 100 ? 'Overloaded' : utilization >= 75 ? 'Optimal' : 'Available';
    const statusClass =
      utilization > 100
        ? 'text-red-700 dark:text-red-400'
        : utilization >= 75
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-emerald-700 dark:text-emerald-400';

    return {
      member: m,
      tasks: memberTasks,
      allocatedHours,
      capacity: Number(m.weeklyCapacityHours) || 40,
      utilization,
      statusLabel,
      statusClass,
    };
  });

  const chartData = workloadRows.map((row) => ({
    name: row.member.displayName.split(' ')[0],
    Allocated: row.allocatedHours,
    Capacity: row.capacity,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Workload & Capacity
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Balance active task hours against weekly capacity to prevent bottlenecks and burnout.
        </p>
      </div>

      {/* Chart */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Allocated hours vs. weekly capacity
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">Open tasks only</span>
        </div>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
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
              <Bar dataKey="Allocated" fill="#1E40AF" radius={[4, 4, 0, 0]} maxBarSize={40} />
              <Bar dataKey="Capacity" fill="#94A3B8" radius={[4, 4, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detailed Capacity Matrix */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
        {workloadRows.map((row) => (
          <div key={row.member.memberId} className="p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar name={row.member.displayName} src={row.member.photoURL} size="md" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {row.member.displayName}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {row.member.title || ROLE_LABELS[row.member.role]} · {row.member.department || 'General'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs shrink-0">
                <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  {row.allocatedHours}h / {row.capacity}h
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                  {row.utilization}%
                </span>
                <span className={`font-medium ${row.statusClass}`}>{row.statusLabel}</span>
              </div>
            </div>

            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  row.utilization > 100
                    ? 'bg-red-600'
                    : row.utilization >= 75
                    ? 'bg-amber-500'
                    : 'bg-[#1E40AF] dark:bg-[#3B82F6]'
                }`}
                style={{ width: `${Math.min(100, row.utilization)}%` }}
              />
            </div>

            {row.tasks.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {row.tasks.map((t) => (
                  <button
                    key={t.taskId}
                    type="button"
                    onClick={() => onSelectTask(t)}
                    className="text-xs px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-[#1E40AF] text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                  >
                    <span className="font-mono text-slate-400 mr-1.5">{t.code}</span>
                    <span>{t.title}</span>
                    <span className="font-mono text-slate-400 ml-1.5">{t.estimatedHours}h</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {workloadRows.length === 0 && (
          <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
            Add internal team members in Team & Access to start planning capacity.
          </div>
        )}
      </div>
    </div>
  );
}

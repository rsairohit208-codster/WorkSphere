import { useState } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import {
  formatDateShort,
  isTaskOverdue,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  type Project,
  type Task,
  type TaskStatus,
} from '../types';

interface MyTasksViewProps {
  tasks: Task[];
  projects: Project[];
  currentUserId: string;
  isClientMode: boolean;
  searchQuery: string;
  onSelectTask: (task: Task) => void;
  onToggleDone: (task: Task) => void;
}

export function MyTasksView({
  tasks,
  projects,
  currentUserId,
  isClientMode,
  searchQuery,
  onSelectTask,
  onToggleDone,
}: MyTasksViewProps) {
  const [scope, setScope] = useState<'mine' | 'all'>(isClientMode ? 'all' : 'mine');
  const [statusFilter, setStatusFilter] = useState<'open' | 'done' | 'all'>('open');

  const projectMap = new Map(projects.map((p) => [p.projectId, p]));
  const q = searchQuery.trim().toLowerCase();

  const filtered = tasks
    .filter((t) => {
      if (scope === 'mine' && t.assigneeId !== currentUserId) return false;
      if (statusFilter === 'open' && t.status === 'done') return false;
      if (statusFilter === 'done' && t.status !== 'done') return false;
      if (q) {
        return (
          t.title.toLowerCase().includes(q) ||
          t.code.toLowerCase().includes(q) ||
          (projectMap.get(t.projectId)?.name || '').toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {isClientMode ? 'Deliverables' : 'My Tasks'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {isClientMode
            ? 'All shared deliverables across active client projects.'
            : 'Focus on your assigned work and upcoming deadlines across all projects.'}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {!isClientMode && (
          <div className="flex items-center gap-1 p-1 bg-slate-200/60 dark:bg-slate-800/80 rounded-lg">
            {([
              { id: 'mine', label: 'Assigned to me' },
              { id: 'all', label: 'All workspace tasks' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setScope(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  scope === item.id
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-1 p-1 bg-slate-200/60 dark:bg-slate-800/80 rounded-lg">
          {([
            { id: 'open', label: 'Open' },
            { id: 'done', label: 'Completed' },
            { id: 'all', label: 'All' },
          ] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                statusFilter === item.id
                  ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
            No tasks match this view.
          </div>
        ) : (
          filtered.map((t) => {
            const prj = projectMap.get(t.projectId);
            const pr = TASK_PRIORITY_META[t.priority];
            const st = TASK_STATUS_META[t.status as TaskStatus];
            const overdue = isTaskOverdue(t);
            return (
              <div
                key={t.taskId}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {!isClientMode && (
                    <button
                      type="button"
                      onClick={() => onToggleDone(t)}
                      aria-label={`Toggle completion for ${t.title}`}
                      className="text-slate-400 hover:text-emerald-600 cursor-pointer shrink-0"
                    >
                      {t.status === 'done' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectTask(t)}
                    className="text-left min-w-0 cursor-pointer"
                  >
                    <div className={`text-sm font-medium truncate ${t.status === 'done' ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'}`}>
                      {t.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono">{t.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{prj?.name || 'Project'}</span>
                      <span aria-hidden="true">·</span>
                      <span className={st.textClass}>{st.label}</span>
                      <span aria-hidden="true">·</span>
                      <span className={pr.textClass}>{pr.label}</span>
                    </div>
                  </button>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span className="hidden sm:inline font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {t.estimatedHours}h
                  </span>
                  <span className={`font-mono text-xs tabular-nums whitespace-nowrap ${overdue ? 'text-red-700 dark:text-red-400 font-medium' : 'text-slate-500 dark:text-slate-400'}`}>
                    {formatDateShort(t.dueDate)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

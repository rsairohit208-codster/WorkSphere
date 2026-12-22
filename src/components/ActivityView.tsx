import { useState } from 'react';
import { formatRelativeTime, type Activity, type Project, type TargetType } from '../types';

interface ActivityViewProps {
  activities: Activity[];
  projects: Project[];
}

export function ActivityView({ activities, projects }: ActivityViewProps) {
  const [filterType, setFilterType] = useState<'all' | TargetType>('all');
  const projectMap = new Map(projects.map((p) => [p.projectId, p.name]));

  const filtered = activities.filter((a) => filterType === 'all' || a.targetType === filterType);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Activity Log
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Immutable audit trail of project updates, task changes, milestones, documents, and team events.
        </p>
      </div>

      <div className="flex items-center gap-1 p-1 bg-slate-200/60 dark:bg-slate-800/80 rounded-lg w-fit overflow-x-auto max-w-full">
        {([
          { id: 'all', label: 'All' },
          { id: 'project', label: 'Projects' },
          { id: 'task', label: 'Tasks' },
          { id: 'milestone', label: 'Milestones' },
          { id: 'document', label: 'Documents' },
          { id: 'member', label: 'Team' },
          { id: 'template', label: 'Templates' },
        ] as const).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilterType(item.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filterType === item.id
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800/80">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
            No recorded events match this category yet.
          </div>
        ) : (
          filtered.map((act) => (
            <div key={act.activityId} className="px-6 py-4 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{act.actorName}</span>{' '}
                  {act.action}{' '}
                  {act.targetTitle && (
                    <span className="font-medium text-slate-900 dark:text-slate-100">{act.targetTitle}</span>
                  )}
                </p>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 capitalize">
                  {act.targetType}
                  {act.projectId && projectMap.get(act.projectId) ? ` · ${projectMap.get(act.projectId)}` : ''}
                </div>
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-400 shrink-0">
                {formatRelativeTime(act.createdAt)}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

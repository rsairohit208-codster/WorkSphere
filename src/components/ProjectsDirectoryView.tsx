import { useState } from 'react';
import { Plus, Trash2, ArrowUpRight, CopyCheck } from 'lucide-react';
import {
  computeProjectProgress,
  formatDateShort,
  PROJECT_HEALTH_META,
  PROJECT_STATUS_LABELS,
  type Project,
  type ProjectStatus,
  type Task,
} from '../types';

interface ProjectsDirectoryViewProps {
  projects: Project[];
  tasks: Task[];
  searchQuery: string;
  isClientMode: boolean;
  canCreate: boolean;
  canDelete: boolean;
  onSelectProject: (projectId: string) => void;
  onOpenNewProject: () => void;
  onOpenTemplates: () => void;
  onDeleteProject: (projectId: string) => void;
}

export function ProjectsDirectoryView({
  projects,
  tasks,
  searchQuery,
  isClientMode,
  canCreate,
  canDelete,
  onSelectProject,
  onOpenNewProject,
  onOpenTemplates,
  onDeleteProject,
}: ProjectsDirectoryViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');

  const q = searchQuery.trim().toLowerCase();
  const filtered = projects.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (q) {
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.clientName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filters: { id: 'all' | ProjectStatus; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'active', label: 'Active' },
    { id: 'planning', label: 'Planning' },
    { id: 'on_hold', label: 'On Hold' },
    { id: 'completed', label: 'Completed' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {isClientMode ? 'Shared Projects' : 'Projects'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {isClientMode
              ? 'View status, deliverables, and timelines for projects shared with your organization.'
              : 'Organize active client engagements and internal initiatives across your workspace.'}
          </p>
        </div>

        {canCreate && !isClientMode && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenTemplates}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
            >
              <CopyCheck className="w-3.5 h-3.5" />
              From template
            </button>
            <button
              type="button"
              onClick={onOpenNewProject}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Project
            </button>
          </div>
        )}
      </div>

      {/* Interactive segmented status filter */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/60 dark:bg-slate-800/80 rounded-lg w-fit overflow-x-auto max-w-full">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setStatusFilter(f.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              statusFilter === f.id
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Project Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            {projects.length === 0
              ? 'No projects have been created in this workspace yet.'
              : 'No projects match your current search or status filter.'}
          </p>
          {canCreate && !isClientMode && projects.length === 0 && (
            <button
              type="button"
              onClick={onOpenNewProject}
              className="px-4 py-2 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer"
            >
              Create First Project
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((p) => {
            const pTasks = tasks.filter((t) => t.projectId === p.projectId);
            const doneCount = pTasks.filter((t) => t.status === 'done').length;
            const pct = computeProjectProgress(tasks, p.projectId);
            const health = PROJECT_HEALTH_META[p.health];

            return (
              <div
                key={p.projectId}
                className="group bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-xl p-5 flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <span className="font-mono font-medium">{p.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{PROJECT_STATUS_LABELS[p.status]}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-medium ${health.textClass}`}>{health.label}</span>
                    </div>
                    {canDelete && !isClientMode && (
                      <button
                        type="button"
                        onClick={() => onDeleteProject(p.projectId)}
                        title="Delete project"
                        aria-label={`Delete ${p.name}`}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-400 hover:text-red-600 transition-opacity cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProject(p.projectId)}
                    className="text-left group/title inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 group-hover/title:text-[#1E40AF] dark:group-hover/title:text-[#60A5FA] transition-colors">
                      {p.name}
                    </h2>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 opacity-0 group-hover/title:opacity-100 transition-opacity shrink-0" />
                  </button>

                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                    {p.description || 'No project summary provided.'}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        {doneCount}/{pTasks.length} tasks done
                      </span>
                      <span className="font-mono font-medium tabular-nums text-slate-700 dark:text-slate-300">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#1E40AF] dark:bg-[#3B82F6] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate">
                      {p.clientName || 'Internal'} {p.clientVisible ? '· Client Shared' : '· Internal Only'}
                    </span>
                    <span className="font-mono tabular-nums shrink-0 ml-2">
                      Due {formatDateShort(p.dueDate)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

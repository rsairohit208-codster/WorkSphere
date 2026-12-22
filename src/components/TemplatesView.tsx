import { Plus, Play, Trash2, CopyCheck } from 'lucide-react';
import type { ProjectTemplate } from '../types';

interface TemplatesViewProps {
  templates: ProjectTemplate[];
  canManage: boolean;
  canDelete: boolean;
  onOpenNewTemplate: () => void;
  onUseTemplate: (tpl: ProjectTemplate) => void;
  onDeleteTemplate: (templateId: string) => void;
}

export function TemplatesView({
  templates,
  canManage,
  canDelete,
  onOpenNewTemplate,
  onUseTemplate,
  onDeleteTemplate,
}: TemplatesViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Project Templates
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Standardize repeatable workflows with pre-built tasks, milestones, and timelines.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={onOpenNewTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Template
          </button>
        )}
      </div>

      {templates.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
          <CopyCheck className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            Save reusable project blueprints to launch recurring engagements in seconds.
          </p>
          {canManage && (
            <button
              type="button"
              onClick={onOpenNewTemplate}
              className="px-4 py-2 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer"
            >
              Create First Template
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {templates.map((tpl) => (
            <div
              key={tpl.templateId}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {tpl.category || 'Workflow'} · <span className="font-mono tabular-nums">{tpl.defaultDurationDays}d</span> · <span className="font-mono tabular-nums">{tpl.taskCount} tasks</span> · <span className="font-mono tabular-nums">{tpl.milestoneCount} milestones</span>
                  </span>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDeleteTemplate(tpl.templateId)}
                      aria-label={`Delete template ${tpl.name}`}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {tpl.name}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {tpl.description}
                </p>

                {tpl.taskTitles.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
                      Included checklist
                    </div>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {tpl.taskTitles.slice(0, 4).map((title, idx) => (
                        <li key={`${title}-${idx}`} className="truncate">
                          <span className="font-mono text-slate-400 mr-2">{idx + 1}.</span>
                          {title}
                        </li>
                      ))}
                      {tpl.taskTitles.length > 4 && (
                        <li className="text-slate-400 text-[11px]">
                          +{tpl.taskTitles.length - 4} more tasks
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </div>

              {canManage && (
                <button
                  type="button"
                  onClick={() => onUseTemplate(tpl)}
                  className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-[#1E40AF] hover:text-white hover:border-[#1E40AF] text-slate-800 dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Launch Project from Template
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

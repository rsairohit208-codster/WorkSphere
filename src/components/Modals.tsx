import { useState } from 'react';
import { X } from 'lucide-react';
import {
  sanitizeProjectCode,
  todayIso,
  type DocCategory,
  type MilestoneStatus,
  type Project,
  type ProjectHealth,
  type ProjectStatus,
  type ProjectTemplate,
  type Role,
  type TaskPriority,
  type TaskStatus,
  type WorkspaceMember,
} from '../types';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalShell({ title, subtitle, onClose, children }: ModalShellProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 shrink-0">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close modal" className="p-1 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/25 focus:border-[#1E40AF]';

const labelCls = 'block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1';

// ---- New Workspace Modal ----
export function NewWorkspaceModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (input: { name: string; description: string; industry: string }) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('Software & Technology');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    setBusy(true);
    try {
      await onSubmit({ name: name.trim(), industry, description: description.trim() });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell title="Create workspace" subtitle="Organize separate companies, clients, or departments." onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="m-ws-name" className={labelCls}>Workspace name</label>
          <input id="m-ws-name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Meridian Operations" className={inputCls} />
        </div>
        <div>
          <label htmlFor="m-ws-ind" className={labelCls}>Industry</label>
          <select id="m-ws-ind" value={industry} onChange={(e) => setIndustry(e.target.value)} className={inputCls}>
            <option>Software & Technology</option>
            <option>Digital Agency</option>
            <option>Consulting & Ops</option>
            <option>Marketing & Creative</option>
            <option>Product Startup</option>
          </select>
        </div>
        <div>
          <label htmlFor="m-ws-desc" className={labelCls}>Description</label>
          <textarea id="m-ws-desc" rows={3} maxLength={400} value={description} onChange={(e) => setDescription(e.target.value)} className={`${inputCls} resize-none`} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer">Cancel</button>
          <button type="submit" disabled={busy} className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-60 text-white cursor-pointer">{busy ? 'Creating...' : 'Create Workspace'}</button>
        </div>
      </form>
    </ModalShell>
  );
}

// ---- New Project Modal ----
export function NewProjectModal({
  onClose,
  onSubmit,
  template,
}: {
  onClose: () => void;
  template?: ProjectTemplate | null;
  onSubmit: (input: {
    name: string;
    code: string;
    description: string;
    status: ProjectStatus;
    health: ProjectHealth;
    clientName: string;
    clientVisible: boolean;
    startDate: string;
    dueDate: string;
    budgetHours: number;
  }) => Promise<void>;
}) {
  const [name, setName] = useState(template ? `${template.name} Project` : '');
  const [code, setCode] = useState(template ? sanitizeProjectCode(template.name.slice(0, 4)) : '');
  const [description, setDescription] = useState(template?.description || '');
  const [clientName, setClientName] = useState('');
  const [clientVisible, setClientVisible] = useState(true);
  const [startDate, setStartDate] = useState(todayIso());
  const [dueDate, setDueDate] = useState(todayIso(template?.defaultDurationDays || 30));
  const [budgetHours, setBudgetHours] = useState('120');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    setBusy(true);
    try {
      await onSubmit({
        name: name.trim(),
        code: sanitizeProjectCode(code || name.slice(0, 3)),
        description: description.trim(),
        status: 'active',
        health: 'on_track',
        clientName: clientName.trim(),
        clientVisible,
        startDate,
        dueDate,
        budgetHours: Math.max(0, Number(budgetHours) || 0),
      });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      title={template ? `Launch from "${template.name}"` : 'New project'}
      subtitle={template ? `Creates ${template.taskCount} tasks and ${template.milestoneCount} milestones automatically.` : 'Establish scope, timeline, budget hours, and client visibility.'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label htmlFor="m-p-name" className={labelCls}>Project name</label>
            <input id="m-p-name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Q2 Partner Portal" className={inputCls} />
          </div>
          <div>
            <label htmlFor="m-p-code" className={labelCls}>Key code</label>
            <input id="m-p-code" maxLength={8} value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="QPP" className={`${inputCls} font-mono`} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="m-p-client" className={labelCls}>Client / Department</label>
            <input id="m-p-client" maxLength={100} value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Acme Corp" className={inputCls} />
          </div>
          <div>
            <label htmlFor="m-p-budget" className={labelCls}>Budget hours</label>
            <input id="m-p-budget" type="number" min={0} max={10000} value={budgetHours} onChange={(e) => setBudgetHours(e.target.value)} className={`${inputCls} font-mono tabular-nums`} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="m-p-start" className={labelCls}>Start date</label>
            <input id="m-p-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={`${inputCls} font-mono`} />
          </div>
          <div>
            <label htmlFor="m-p-due" className={labelCls}>Target due date</label>
            <input id="m-p-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={`${inputCls} font-mono`} />
          </div>
        </div>
        <div>
          <label htmlFor="m-p-desc" className={labelCls}>Summary</label>
          <textarea id="m-p-desc" rows={3} maxLength={1200} value={description} onChange={(e) => setDescription(e.target.value)} className={`${inputCls} resize-none`} />
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={clientVisible} onChange={(e) => setClientVisible(e.target.checked)} className="rounded border-slate-300" />
          Share project in client portal
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer">Cancel</button>
          <button type="submit" disabled={busy} className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-60 text-white cursor-pointer">{busy ? 'Launching...' : template ? 'Launch Project' : 'Create Project'}</button>
        </div>
      </form>
    </ModalShell>
  );
}

// ---- New Task Modal ----
export function NewTaskModal({
  projects,
  members,
  defaultProjectId,
  defaultStatus = 'todo',
  defaultDueDate,
  onClose,
  onSubmit,
}: {
  projects: Project[];
  members: WorkspaceMember[];
  defaultProjectId?: string;
  defaultStatus?: TaskStatus;
  defaultDueDate?: string;
  onClose: () => void;
  onSubmit: (input: {
    projectId: string;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    assigneeId: string;
    startDate: string;
    dueDate: string;
    estimatedHours: number;
    clientVisible: boolean;
    tags: string[];
  }) => Promise<void>;
}) {
  const [projectId, setProjectId] = useState(defaultProjectId || projects[0]?.projectId || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [assigneeId, setAssigneeId] = useState(members[0]?.memberId || '');
  const [startDate, setStartDate] = useState(todayIso());
  const [dueDate, setDueDate] = useState(defaultDueDate || todayIso(7));
  const [estimatedHours, setEstimatedHours] = useState('6');
  const [clientVisible, setClientVisible] = useState(true);
  const [tagsText, setTagsText] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || title.trim().length < 2) return;
    setBusy(true);
    try {
      await onSubmit({
        projectId,
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        assigneeId,
        startDate,
        dueDate,
        estimatedHours: Math.max(0, Number(estimatedHours) || 0),
        clientVisible,
        tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 8),
      });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell title="New task" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="m-t-prj" className={labelCls}>Project</label>
          <select id="m-t-prj" required value={projectId} onChange={(e) => setProjectId(e.target.value)} className={inputCls}>
            {projects.map((p) => (
              <option key={p.projectId} value={p.projectId}>{p.code} — {p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="m-t-title" className={labelCls}>Task title</label>
          <input id="m-t-title" required maxLength={180} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Prepare Q2 stakeholder deck" className={inputCls} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="m-t-status" className={labelCls}>Status</label>
            <select id="m-t-status" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)} className={inputCls}>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="in_review">In Review</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div>
            <label htmlFor="m-t-pr" className={labelCls}>Priority</label>
            <select id="m-t-pr" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className={inputCls}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="m-t-ass" className={labelCls}>Assignee</label>
            <select id="m-t-ass" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className={inputCls}>
              <option value="">Unassigned</option>
              {members.filter((m) => m.role !== 'client').map((m) => (
                <option key={m.memberId} value={m.memberId}>{m.displayName}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="m-t-hrs" className={labelCls}>Estimated hours</label>
            <input id="m-t-hrs" type="number" min={0} max={500} value={estimatedHours} onChange={(e) => setEstimatedHours(e.target.value)} className={`${inputCls} font-mono tabular-nums`} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="m-t-start" className={labelCls}>Start date</label>
            <input id="m-t-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={`${inputCls} font-mono`} />
          </div>
          <div>
            <label htmlFor="m-t-due" className={labelCls}>Due date</label>
            <input id="m-t-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={`${inputCls} font-mono`} />
          </div>
        </div>
        <div>
          <label htmlFor="m-t-desc" className={labelCls}>Description</label>
          <textarea id="m-t-desc" rows={3} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} className={`${inputCls} resize-none`} />
        </div>
        <div>
          <label htmlFor="m-t-tags" className={labelCls}>Labels (comma-separated)</label>
          <input id="m-t-tags" value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="Design, QA" className={inputCls} />
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={clientVisible} onChange={(e) => setClientVisible(e.target.checked)} className="rounded border-slate-300" />
          Visible in client portal
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer">Cancel</button>
          <button type="submit" disabled={busy || !projectId} className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-60 text-white cursor-pointer">{busy ? 'Saving...' : 'Create Task'}</button>
        </div>
      </form>
    </ModalShell>
  );
}

// ---- New Milestone Modal ----
export function NewMilestoneModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (input: { title: string; description: string; dueDate: string; status: MilestoneStatus; clientVisible: boolean }) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(todayIso(14));
  const [status, setStatus] = useState<MilestoneStatus>('planned');
  const [clientVisible, setClientVisible] = useState(true);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) return;
    setBusy(true);
    try {
      await onSubmit({ title: title.trim(), description: description.trim(), dueDate, status, clientVisible });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell title="Add milestone" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="m-ms-t" className={labelCls}>Milestone title</label>
          <input id="m-ms-t" required maxLength={140} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Beta sign-off" className={inputCls} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="m-ms-d" className={labelCls}>Target date</label>
            <input id="m-ms-d" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={`${inputCls} font-mono`} />
          </div>
          <div>
            <label htmlFor="m-ms-s" className={labelCls}>Status</label>
            <select id="m-ms-s" value={status} onChange={(e) => setStatus(e.target.value as MilestoneStatus)} className={inputCls}>
              <option value="planned">Planned</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="delayed">Delayed</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="m-ms-desc" className={labelCls}>Acceptance criteria</label>
          <textarea id="m-ms-desc" rows={3} maxLength={800} value={description} onChange={(e) => setDescription(e.target.value)} className={`${inputCls} resize-none`} />
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={clientVisible} onChange={(e) => setClientVisible(e.target.checked)} className="rounded border-slate-300" />
          Visible in client portal
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer">Cancel</button>
          <button type="submit" disabled={busy} className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-60 text-white cursor-pointer">{busy ? 'Adding...' : 'Add Milestone'}</button>
        </div>
      </form>
    </ModalShell>
  );
}

// ---- New Document Modal ----
export function NewDocumentModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (input: { title: string; category: DocCategory; content: string; externalUrl: string; clientVisible: boolean }) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocCategory>('brief');
  const [externalUrl, setExternalUrl] = useState('');
  const [content, setContent] = useState('');
  const [clientVisible, setClientVisible] = useState(true);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) return;
    setBusy(true);
    try {
      await onSubmit({ title: title.trim(), category, externalUrl: externalUrl.trim(), content: content.trim(), clientVisible });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell title="Share project document" subtitle="Store structured notes or link external files (Figma, Docs, Drive)." onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="m-doc-t" className={labelCls}>Title</label>
          <input id="m-doc-t" required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Discovery Summary & Scope" className={inputCls} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="m-doc-cat" className={labelCls}>Category</label>
            <select id="m-doc-cat" value={category} onChange={(e) => setCategory(e.target.value as DocCategory)} className={inputCls}>
              <option value="brief">Brief</option>
              <option value="spec">Specification</option>
              <option value="contract">Contract</option>
              <option value="meeting_notes">Meeting Notes</option>
              <option value="resource">Resource</option>
            </select>
          </div>
          <div>
            <label htmlFor="m-doc-url" className={labelCls}>External link (optional)</label>
            <input id="m-doc-url" type="url" maxLength={500} value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} placeholder="https://..." className={inputCls} />
          </div>
        </div>
        <div>
          <label htmlFor="m-doc-c" className={labelCls}>Document content</label>
          <textarea id="m-doc-c" rows={6} maxLength={12000} value={content} onChange={(e) => setContent(e.target.value)} className={`${inputCls} resize-none`} />
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={clientVisible} onChange={(e) => setClientVisible(e.target.checked)} className="rounded border-slate-300" />
          Visible in client portal
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer">Cancel</button>
          <button type="submit" disabled={busy} className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-60 text-white cursor-pointer">{busy ? 'Saving...' : 'Share Document'}</button>
        </div>
      </form>
    </ModalShell>
  );
}

// ---- New Template Modal ----
export function NewTemplateModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (input: { name: string; category: string; description: string; defaultDurationDays: number; taskTitles: string[]; milestoneTitles: string[] }) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Operations');
  const [duration, setDuration] = useState('30');
  const [description, setDescription] = useState('');
  const [tasksRaw, setTasksRaw] = useState('Kickoff & alignment\nExecution sprint\nQA review\nFinal delivery');
  const [milestonesRaw, setMilestonesRaw] = useState('Scope Approved\nFinal Launch');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    setBusy(true);
    try {
      await onSubmit({
        name: name.trim(),
        category: category.trim(),
        description: description.trim(),
        defaultDurationDays: Math.max(1, Number(duration) || 30),
        taskTitles: tasksRaw.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 12),
        milestoneTitles: milestonesRaw.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 8),
      });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell title="Create project template" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="m-tpl-n" className={labelCls}>Template name</label>
          <input id="m-tpl-n" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Quarterly Marketing Campaign" className={inputCls} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="m-tpl-cat" className={labelCls}>Category</label>
            <input id="m-tpl-cat" maxLength={60} value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="m-tpl-dur" className={labelCls}>Default duration (days)</label>
            <input id="m-tpl-dur" type="number" min={1} max={365} value={duration} onChange={(e) => setDuration(e.target.value)} className={`${inputCls} font-mono tabular-nums`} />
          </div>
        </div>
        <div>
          <label htmlFor="m-tpl-desc" className={labelCls}>Description</label>
          <textarea id="m-tpl-desc" rows={2} maxLength={600} value={description} onChange={(e) => setDescription(e.target.value)} className={`${inputCls} resize-none`} />
        </div>
        <div>
          <label htmlFor="m-tpl-tasks" className={labelCls}>Default tasks (one per line, max 12)</label>
          <textarea id="m-tpl-tasks" rows={4} value={tasksRaw} onChange={(e) => setTasksRaw(e.target.value)} className={`${inputCls} resize-none text-xs`} />
        </div>
        <div>
          <label htmlFor="m-tpl-ms" className={labelCls}>Default milestones (one per line, max 8)</label>
          <textarea id="m-tpl-ms" rows={2} value={milestonesRaw} onChange={(e) => setMilestonesRaw(e.target.value)} className={`${inputCls} resize-none text-xs`} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer">Cancel</button>
          <button type="submit" disabled={busy} className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-60 text-white cursor-pointer">{busy ? 'Saving...' : 'Save Template'}</button>
        </div>
      </form>
    </ModalShell>
  );
}

// ---- Add Roster Member Modal ----
export function AddRosterMemberModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (input: { displayName: string; role: Exclude<Role, 'owner'>; title: string; department: string; weeklyCapacityHours: number }) => Promise<void>;
}) {
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<Exclude<Role, 'owner'>>('member');
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [capacity, setCapacity] = useState('40');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setBusy(true);
    try {
      await onSubmit({
        displayName: displayName.trim(),
        role,
        title: title.trim() || 'Team Member',
        department: department.trim(),
        weeklyCapacityHours: Math.max(0, Math.min(80, Number(capacity) || 40)),
      });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell title="Add team member" subtitle="Add a collaborator for task assignment and workload planning." onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="m-mem-n" className={labelCls}>Full name</label>
          <input id="m-mem-n" required maxLength={100} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Jordan Lee" className={inputCls} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="m-mem-role" className={labelCls}>Role</label>
            <select id="m-mem-role" value={role} onChange={(e) => setRole(e.target.value as Exclude<Role, 'owner'>)} className={inputCls}>
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
              <option value="member">Member</option>
              <option value="client">Client</option>
            </select>
          </div>
          <div>
            <label htmlFor="m-mem-cap" className={labelCls}>Weekly capacity (hrs)</label>
            <input id="m-mem-cap" type="number" min={0} max={80} value={capacity} onChange={(e) => setCapacity(e.target.value)} className={`${inputCls} font-mono tabular-nums`} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="m-mem-title" className={labelCls}>Job title</label>
            <input id="m-mem-title" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Product Designer" className={inputCls} />
          </div>
          <div>
            <label htmlFor="m-mem-dept" className={labelCls}>Department</label>
            <input id="m-mem-dept" maxLength={80} value={department} onChange={(e) => setDepartment(e.target.value)} className={inputCls} />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer">Cancel</button>
          <button type="submit" disabled={busy} className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-60 text-white cursor-pointer">{busy ? 'Adding...' : 'Add Member'}</button>
        </div>
      </form>
    </ModalShell>
  );
}

// ---- Invite Member Modal ----
export function InviteMemberModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (input: { email: string; role: Exclude<Role, 'owner'> }) => Promise<void>;
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Exclude<Role, 'owner'>>('member');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    try {
      await onSubmit({ email: email.trim(), role });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell title="Invite by email" subtitle="Emails are stored privately and visible only to workspace owners and admins." onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="m-inv-e" className={labelCls}>Email address</label>
          <input id="m-inv-e" type="email" required maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="colleague@company.com" className={inputCls} />
        </div>
        <div>
          <label htmlFor="m-inv-r" className={labelCls}>Workspace role</label>
          <select id="m-inv-r" value={role} onChange={(e) => setRole(e.target.value as Exclude<Role, 'owner'>)} className={inputCls}>
            <option value="admin">Admin — manage members & settings</option>
            <option value="manager">Manager — manage projects & visibility</option>
            <option value="member">Member — contribute to tasks & docs</option>
            <option value="client">Client — view shared projects only</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer">Cancel</button>
          <button type="submit" disabled={busy} className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-60 text-white cursor-pointer">{busy ? 'Sending...' : 'Send Invitation'}</button>
        </div>
      </form>
    </ModalShell>
  );
}

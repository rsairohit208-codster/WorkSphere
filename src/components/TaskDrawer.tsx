import { useEffect, useState } from 'react';
import { Trash2, X, Send } from 'lucide-react';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  formatRelativeTime,
  ROLE_LABELS,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  type Message,
  type Role,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type WorkspaceMember,
} from '../types';
import { Avatar } from './Avatar';

interface TaskDrawerProps {
  workspaceId: string;
  task: Task;
  members: WorkspaceMember[];
  currentRole: Role;
  isClientMode: boolean;
  canToggleClientVisible: boolean;
  canDelete: boolean;
  onClose: () => void;
  onSave: (updates: Partial<{
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    assigneeId: string;
    assigneeName: string;
    startDate: string;
    dueDate: string;
    estimatedHours: number;
    clientVisible: boolean;
    tags: string[];
  }>) => Promise<void>;
  onDelete: () => Promise<void>;
  onPostComment: (body: string, clientVisible: boolean) => Promise<void>;
}

export function TaskDrawer({
  workspaceId,
  task,
  members,
  currentRole,
  isClientMode,
  canToggleClientVisible,
  canDelete,
  onClose,
  onSave,
  onDelete,
  onPostComment,
}: TaskDrawerProps) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [assigneeId, setAssigneeId] = useState(task.assigneeId);
  const [startDate, setStartDate] = useState(task.startDate);
  const [dueDate, setDueDate] = useState(task.dueDate);
  const [estimatedHours, setEstimatedHours] = useState(String(task.estimatedHours));
  const [clientVisible, setClientVisible] = useState(task.clientVisible);
  const [tagsText, setTagsText] = useState(task.tags.join(', '));
  const [saving, setSaving] = useState(false);

  // Task comments
  const [comments, setComments] = useState<Message[]>([]);
  const [commentBody, setCommentBody] = useState('');

  useEffect(() => {
    setTitle(task.title);
    setDescription(task.description);
    setStatus(task.status);
    setPriority(task.priority);
    setAssigneeId(task.assigneeId);
    setStartDate(task.startDate);
    setDueDate(task.dueDate);
    setEstimatedHours(String(task.estimatedHours));
    setClientVisible(task.clientVisible);
    setTagsText(task.tags.join(', '));
  }, [task]);

  useEffect(() => {
    const path = `workspaces/${workspaceId}/messages`;
    const q = query(
      collection(db, path),
      where('taskId', '==', task.taskId),
      ...(currentRole === 'client' ? [where('clientVisible', '==', true)] : []),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as Message)
          .filter((c) => c.projectId === task.projectId);
        list.sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
        setComments(isClientMode ? list.filter((c) => c.clientVisible) : list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [workspaceId, task.projectId, task.taskId, currentRole, isClientMode]);

  const handleSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const selectedMember = members.find((m) => m.memberId === assigneeId);
      const parsedTags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 8);
      await onSave({
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        assigneeId: assigneeId || '',
        assigneeName: selectedMember?.displayName || '',
        startDate,
        dueDate,
        estimatedHours: Math.max(0, Number(estimatedHours) || 0),
        ...(canToggleClientVisible ? { clientVisible } : {}),
        tags: parsedTags,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    await onPostComment(commentBody.trim(), true);
    setCommentBody('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full max-w-lg bg-white dark:bg-[#111827] border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono font-medium">{task.code}</span>
            <span>·</span>
            <span>{TASK_STATUS_META[task.status].label}</span>
          </div>
          <div className="flex items-center gap-1">
            {canDelete && !isClientMode && (
              <button
                type="button"
                onClick={() => void onDelete()}
                aria-label="Delete task"
                className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div>
            <label htmlFor="task-title" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Title
            </label>
            <input
              id="task-title"
              type="text"
              readOnly={isClientMode}
              maxLength={180}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-base font-display font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/25"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-status" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Status
              </label>
              <select
                id="task-status"
                disabled={isClientMode}
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                {Object.entries(TASK_STATUS_META).map(([k, m]) => (
                  <option key={k} value={k}>{m.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-priority" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Priority
              </label>
              <select
                id="task-priority"
                disabled={isClientMode}
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                {Object.entries(TASK_PRIORITY_META).map(([k, m]) => (
                  <option key={k} value={k}>{m.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-assignee" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Assignee
              </label>
              <select
                id="task-assignee"
                disabled={isClientMode}
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.memberId} value={m.memberId}>
                    {m.displayName} ({ROLE_LABELS[m.role]})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-hours" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Estimated hours
              </label>
              <input
                id="task-hours"
                type="number"
                min={0}
                max={500}
                readOnly={isClientMode}
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-start" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Start date
              </label>
              <input
                id="task-start"
                type="date"
                readOnly={isClientMode}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="task-due" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Due date
              </label>
              <input
                id="task-due"
                type="date"
                readOnly={isClientMode}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="task-desc" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Description
            </label>
            <textarea
              id="task-desc"
              rows={4}
              readOnly={isClientMode}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 leading-relaxed resize-none"
            />
          </div>

          <div>
            <label htmlFor="task-tags" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Labels (comma-separated)
            </label>
            <input
              id="task-tags"
              type="text"
              readOnly={isClientMode}
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Design, Backend, QA"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </div>

          {!isClientMode && canToggleClientVisible && (
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={clientVisible}
                onChange={(e) => setClientVisible(e.target.checked)}
                className="rounded border-slate-300"
              />
              Visible in client portal
            </label>
          )}

          {/* Task Comments */}
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100">
              Comments ({comments.length})
            </h3>
            <div className="space-y-3">
              {comments.map((c) => (
                <div key={c.messageId} className="flex items-start gap-2.5">
                  <Avatar name={c.authorName} size="xs" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{c.authorName}</span> · {formatRelativeTime(c.createdAt)}
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                      {c.body}
                    </p>
                  </div>
                </div>
              ))}
              {comments.length === 0 && (
                <p className="text-xs text-slate-400">No comments on this task yet.</p>
              )}
            </div>
            <form onSubmit={handleComment} className="flex items-center gap-2">
              <input
                type="text"
                maxLength={2000}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={!commentBody.trim()}
                aria-label="Send comment"
                className="p-2 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-50 text-white cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>

        {/* Footer */}
        {!isClientMode && (
          <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving || !title.trim()}
              onClick={() => void handleSave()}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-60 text-white cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

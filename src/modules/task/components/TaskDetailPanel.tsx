'use client';
import { useEffect, useState } from 'react';
import { CommentThread } from '@/modules/comment/components/CommentThread';

const STATUSES = ['todo', 'in_progress', 'in_review', 'done'];
const PRIORITIES = ['low', 'med', 'high'];

interface TaskDetail {
  id: string; title: string; description: string | null; status: string; priority: string;
  assigneeId: string | null; dueDate: string | null;
  comments: any[]; activity: any[];
}

interface Props {
  taskId: string;
  projId: string;
  onClose: () => void;
  onUpdate: (t: Partial<TaskDetail>) => void;
}

export function TaskDetailPanel({ taskId, projId, onClose, onUpdate }: Props) {
  const [task, setTask] = useState<TaskDetail | null>(null);
  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') ?? '' : '';

  async function load() {
    const res = await fetch(`/api/v1/projects/${projId}/tasks/${taskId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) { const { data } = await res.json(); setTask(data); }
  }

  useEffect(() => { load(); }, [taskId]);

  async function patch(data: Record<string, unknown>) {
    const res = await fetch(`/api/v1/projects/${projId}/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
    if (res.ok) { const { data: updated } = await res.json(); setTask(t => t ? { ...t, ...updated } : t); onUpdate(updated); }
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!task) return null;

  return (
    <div className="fixed inset-0 z-40 flex" onClick={onClose}>
      <div className="flex-1 bg-black/20" />
      <div className="w-[480px] bg-white h-full overflow-y-auto shadow-xl p-6 space-y-4" onClick={e => e.stopPropagation()}>
        <button className="text-gray-400 hover:text-gray-600 text-sm" onClick={onClose}>✕ Close</button>

        <input
          className="w-full text-xl font-bold border-b pb-1 focus:outline-none"
          value={task.title}
          onChange={e => setTask(t => t ? { ...t, title: e.target.value } : t)}
          onBlur={() => patch({ title: task.title })}
        />

        <textarea
          className="w-full border rounded p-2 text-sm resize-none"
          rows={3}
          placeholder="Description..."
          value={task.description ?? ''}
          onChange={e => setTask(t => t ? { ...t, description: e.target.value } : t)}
          onBlur={() => patch({ description: task.description })}
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-gray-500">Status</label>
            <select className="w-full border rounded px-2 py-1 text-sm mt-1" value={task.status}
              onChange={e => { patch({ status: e.target.value }); }}>
              {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">Priority</label>
            <select className="w-full border rounded px-2 py-1 text-sm mt-1" value={task.priority}
              onChange={e => patch({ priority: e.target.value })}>
              {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>

        <div>
          <p className="text-xs text-gray-500 font-medium mb-2">Activity</p>
          <div className="space-y-1 text-xs text-gray-600">
            {task.activity.map((a: any) => (
              <p key={a.id}><span className="font-medium">{a.actor.name}</span> — {a.type.replace('_', ' ')}</p>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs text-gray-500 font-medium mb-2">Comments</p>
          <CommentThread projId={projId} taskId={taskId} comments={task.comments} token={token} onCommentAdded={load} />
        </div>
      </div>
    </div>
  );
}

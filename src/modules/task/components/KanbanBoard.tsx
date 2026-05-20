'use client';
import { useState } from 'react';
import { TaskCard } from './TaskCard';
import { TaskDetailPanel } from './TaskDetailPanel';

const COLUMNS = [
  { status: 'todo', label: 'Todo' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'in_review', label: 'In Review' },
  { status: 'done', label: 'Done' },
] as const;

interface Task { id: string; title: string; status: string; priority: string; assigneeId: string | null; dueDate: string | null; }

export function KanbanBoard({ initialTasks, projId }: { initialTasks: Task[]; projId: string }) {
  const [tasks, setTasks] = useState(initialTasks);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <div className="flex gap-4 p-6 overflow-x-auto h-full">
      {COLUMNS.map(col => (
        <div key={col.status} className="shrink-0 w-72">
          <h3 className="text-xs font-semibold uppercase text-gray-500 mb-3">{col.label}
            <span className="ml-2 text-gray-400">{tasks.filter(t => t.status === col.status).length}</span>
          </h3>
          <div className="space-y-2">
            {tasks.filter(t => t.status === col.status).map(t => (
              <TaskCard key={t.id} task={t} onClick={() => setSelectedId(t.id)} />
            ))}
          </div>
        </div>
      ))}
      {selectedId && (
        <TaskDetailPanel
          taskId={selectedId}
          projId={projId}
          onClose={() => setSelectedId(null)}
          onUpdate={updated => setTasks(prev => prev.map(t => t.id === selectedId ? { ...t, ...updated } : t))}
        />
      )}
    </div>
  );
}

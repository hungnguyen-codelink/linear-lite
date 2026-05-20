const PRIORITY_COLOR = { low: 'bg-gray-200 text-gray-700', med: 'bg-yellow-100 text-yellow-800', high: 'bg-red-100 text-red-800' };

interface Task { id: string; title: string; priority: string; assigneeId: string | null; dueDate: string | null; }

export function TaskCard({ task, onClick }: { task: Task; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full text-left bg-white border rounded-lg p-3 shadow-sm hover:shadow transition-shadow">
      <p className="text-sm font-medium">{task.title}</p>
      <div className="flex items-center gap-2 mt-2">
        <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${PRIORITY_COLOR[task.priority as keyof typeof PRIORITY_COLOR]}`}>
          {task.priority}
        </span>
        {task.dueDate && (
          <span className="text-xs text-gray-500">{new Date(task.dueDate).toLocaleDateString()}</span>
        )}
      </div>
    </button>
  );
}

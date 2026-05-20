"use client";

type Task = {
  id: string;
  title: string;
  priority: string;
  status: string;
  dueDate: string | null;
  assignee: { id: string; name: string } | null;
};

const priorityColors: Record<string, string> = {
  high: "border-l-red-500",
  med: "border-l-yellow-500",
  low: "border-l-gray-300",
};

export function TaskCard({
  task,
  onClick,
}: {
  task: Task;
  onClick: () => void;
}) {
  const isOverdue =
    task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "done";

  return (
    <div
      onClick={onClick}
      className={`cursor-pointer rounded border border-gray-200 border-l-4 bg-white p-3 shadow-sm hover:shadow-md ${priorityColors[task.priority] ?? "border-l-gray-300"}`}
    >
      <p className="text-sm font-medium">{task.title}</p>
      <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
        {task.assignee && (
          <span className="rounded bg-gray-100 px-1.5 py-0.5">
            {task.assignee.name}
          </span>
        )}
        {task.dueDate && (
          <span className={isOverdue ? "text-red-600" : ""}>
            {new Date(task.dueDate).toLocaleDateString()}
          </span>
        )}
        <span className="ml-auto rounded bg-gray-100 px-1.5 py-0.5 text-xs">
          {task.priority}
        </span>
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { CommentThread } from "@/modules/comment/components/CommentThread";

type TaskDetail = {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  dueDate: string | null;
  assignee: { id: string; name: string } | null;
  comments: Array<{
    id: string;
    body: string;
    createdAt: string;
    author: { id: string; name: string };
    replies?: Array<{
      id: string;
      body: string;
      createdAt: string;
      author: { id: string; name: string };
    }>;
  }>;
  activities: Array<{
    id: string;
    type: string;
    metadata: Record<string, unknown>;
    createdAt: string;
    actor: { id: string; name: string };
  }>;
};

const STATUSES = ["todo", "in_progress", "in_review", "done"];
const PRIORITIES = ["low", "med", "high"];

function activityLabel(activity: TaskDetail["activities"][0]): string {
  switch (activity.type) {
    case "created":
      return "created this task";
    case "status_changed":
      return `changed status from ${activity.metadata.oldStatus} to ${activity.metadata.newStatus}`;
    case "assigned":
      return "assigned this task";
    case "unassigned":
      return "unassigned this task";
    case "commented":
      return "added a comment";
    default:
      return activity.type;
  }
}

export function TaskDetailPanel({
  projId,
  taskId,
  onClose,
  onUpdate,
}: {
  projId: string;
  taskId: string;
  onClose: () => void;
  onUpdate: () => void;
}) {
  const [task, setTask] = useState<TaskDetail | null>(null);

  const loadTask = useCallback(() => {
    api<TaskDetail>(`/api/v1/projects/${projId}/tasks/${taskId}`).then(
      (res) => {
        if (res.data) setTask(res.data);
      },
    );
  }, [projId, taskId]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  async function updateField(field: string, value: string | null) {
    const res = await api<TaskDetail>(
      `/api/v1/projects/${projId}/tasks/${taskId}`,
      {
        method: "PATCH",
        body: JSON.stringify({ [field]: value }),
      },
    );
    if (res.error) {
      alert(res.error);
      return;
    }
    loadTask();
    onUpdate();
  }

  if (!task) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-10 bg-black/20"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed inset-y-0 right-0 z-20 flex w-full max-w-lg flex-col border-l bg-white shadow-lg">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">{task.title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-auto px-6 py-4 space-y-6">
          {/* Status */}
          <div>
            <label className="text-xs font-medium text-gray-500">Status</label>
            <select
              value={task.status}
              onChange={(e) => updateField("status", e.target.value)}
              className="mt-1 w-full rounded border px-2 py-1 text-sm"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>

          {/* Priority */}
          <div>
            <label className="text-xs font-medium text-gray-500">
              Priority
            </label>
            <select
              value={task.priority}
              onChange={(e) => updateField("priority", e.target.value)}
              className="mt-1 w-full rounded border px-2 py-1 text-sm"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* Due Date */}
          <div>
            <label className="text-xs font-medium text-gray-500">
              Due Date
            </label>
            <input
              type="date"
              value={task.dueDate?.split("T")[0] ?? ""}
              onChange={(e) =>
                updateField(
                  "dueDate",
                  e.target.value
                    ? new Date(e.target.value).toISOString()
                    : null,
                )
              }
              className="mt-1 w-full rounded border px-2 py-1 text-sm"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-medium text-gray-500">
              Description
            </label>
            <textarea
              value={task.description}
              onChange={(e) =>
                setTask((t) => (t ? { ...t, description: e.target.value } : t))
              }
              onBlur={(e) => updateField("description", e.target.value)}
              rows={4}
              className="mt-1 w-full rounded border px-3 py-2 text-sm"
            />
          </div>

          {/* Activity */}
          <div>
            <h3 className="text-sm font-semibold text-gray-600">Activity</h3>
            <div className="mt-2 space-y-2">
              {task.activities.map((a) => (
                <div key={a.id} className="flex items-center gap-2 text-sm">
                  <span className="font-medium">{a.actor.name}</span>
                  <span className="text-gray-500">{activityLabel(a)}</span>
                  <span className="text-xs text-gray-400">
                    {new Date(a.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Comments */}
          <div>
            <h3 className="text-sm font-semibold text-gray-600">Comments</h3>
            <div className="mt-2">
              <CommentThread
                comments={task.comments}
                projId={projId}
                taskId={taskId}
                onUpdate={loadTask}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

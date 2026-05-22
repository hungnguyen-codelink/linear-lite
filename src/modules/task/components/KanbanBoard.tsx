"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { TaskCard } from "./TaskCard";

type Task = {
  id: string;
  title: string;
  priority: string;
  status: string;
  dueDate: string | null;
  assignee: { id: string; name: string } | null;
};

const COLUMNS = [
  { key: "todo", label: "Todo" },
  { key: "in_progress", label: "In Progress" },
  { key: "in_review", label: "In Review" },
  { key: "done", label: "Done" },
  { key: "blocked", label: "Blocked" },
];

export function KanbanBoard({
  projId,
  onSelectTask,
  refreshKey,
}: {
  projId: string;
  onSelectTask: (taskId: string) => void;
  refreshKey?: number;
}) {
  const [tasks, setTasks] = useState<Task[]>([]);

  const loadTasks = useCallback(() => {
    api<Task[]>(`/api/v1/projects/${projId}/tasks`).then((res) => {
      if (res.data) setTasks(res.data);
    });
  }, [projId]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks, refreshKey]);

  function handleDrop(e: React.DragEvent, targetStatus: string) {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("taskId");
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === targetStatus) return;

    let blockReason: string | undefined;
    if (targetStatus === "blocked") {
      const reason = prompt("Reason for blocking:");
      if (!reason?.trim()) return;
      blockReason = reason.trim();
    }

    api(`/api/v1/projects/${projId}/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: targetStatus,
        ...(blockReason ? { blockReason } : {}),
      }),
    }).then((res) => {
      if (res.error) {
        alert(res.error);
      }
      loadTasks();
    });
  }

  async function handleCreateTask(status: string) {
    const title = prompt("Task title:");
    if (!title) return;

    const res = await api<Task>(`/api/v1/projects/${projId}/tasks`, {
      method: "POST",
      body: JSON.stringify({ title, status }),
    });
    if (res.data) loadTasks();
    else if (res.error) alert(res.error);
  }

  return (
    <div className="flex h-full gap-4 overflow-x-auto p-6">
      {COLUMNS.map((col) => {
        const columnTasks = tasks.filter((t) => t.status === col.key);
        return (
          <div
            key={col.key}
            className={`flex w-72 shrink-0 flex-col rounded-lg ${
              col.key === "blocked" ? "bg-red-50" : "bg-gray-100"
            }`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => handleDrop(e, col.key)}
          >
            <div className="flex items-center justify-between px-3 py-2">
              <h3
                className={`text-sm font-semibold ${
                  col.key === "blocked" ? "text-red-600" : "text-gray-600"
                }`}
              >
                {col.label}
                <span className="ml-2 text-xs text-gray-400">
                  {columnTasks.length}
                </span>
              </h3>
              {col.key !== "blocked" && (
                <button
                  onClick={() => handleCreateTask(col.key)}
                  className="text-lg text-gray-400 hover:text-gray-600"
                >
                  +
                </button>
              )}
            </div>
            <div className="flex flex-col gap-2 overflow-auto p-2">
              {columnTasks.map((task) => (
                <div
                  key={task.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("taskId", task.id);
                  }}
                >
                  <TaskCard
                    task={task}
                    onClick={() => onSelectTask(task.id)}
                  />
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

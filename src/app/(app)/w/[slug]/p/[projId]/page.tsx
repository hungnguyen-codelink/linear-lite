"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { KanbanBoard } from "@/modules/task/components/KanbanBoard";
import { TaskDetailPanel } from "@/modules/task/components/TaskDetailPanel";

export default function ProjectBoardPage() {
  const params = useParams();
  const projId = params.projId as string;
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="relative h-full">
      <KanbanBoard
        projId={projId}
        onSelectTask={setSelectedTaskId}
        refreshKey={refreshKey}
      />
      {selectedTaskId && (
        <TaskDetailPanel
          projId={projId}
          taskId={selectedTaskId}
          onClose={() => setSelectedTaskId(null)}
          onUpdate={() => setRefreshKey((k) => k + 1)}
        />
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";

type Project = {
  id: string;
  name: string;
  slug: string;
  taskCount: number;
};

export default function WorkspaceDashboardPage() {
  const params = useParams();
  const slug = params.slug as string;
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<Project[]>(`/api/v1/workspaces/${slug}/projects`).then((res) => {
      if (res.data) setProjects(res.data);
      setLoading(false);
    });
  }, [slug]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-gray-400">
        Loading...
      </div>
    );
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Projects</h1>
      {projects.length === 0 ? (
        <p className="text-gray-500">
          No projects yet. Create one from the sidebar.
        </p>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <li key={p.id}>
              <Link
                href={`/w/${slug}/p/${p.id}`}
                className="block rounded-lg border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition"
              >
                <h2 className="text-base font-semibold">{p.name}</h2>
                <p className="mt-1 text-xs text-gray-500">
                  {p.taskCount} task{p.taskCount === 1 ? "" : "s"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

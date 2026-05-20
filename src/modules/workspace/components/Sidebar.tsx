"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { api } from "@/lib/api";

type Workspace = {
  id: string;
  name: string;
  slug: string;
  role: string;
};

type Project = {
  id: string;
  name: string;
  slug: string;
  taskCount: number;
};

export function Sidebar() {
  const router = useRouter();
  const params = useParams();
  const currentSlug = params?.slug as string | undefined;
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<Workspace[]>("/api/v1/workspaces").then((res) => {
      if (res.data) setWorkspaces(res.data);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (currentSlug) {
      api<Project[]>(`/api/v1/workspaces/${currentSlug}/projects`).then(
        (res) => {
          if (res.data) setProjects(res.data);
        },
      );
    } else {
      setProjects([]);
    }
  }, [currentSlug]);

  function handleLogout() {
    api("/api/v1/auth/logout", { method: "POST" });
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    router.push("/login");
  }

  async function handleCreateWorkspace() {
    const name = prompt("Workspace name:");
    if (!name) return;
    const slug = name.toLowerCase().replace(/\s+/g, "-");
    const res = await api<Workspace>("/api/v1/workspaces", {
      method: "POST",
      body: JSON.stringify({ name, slug }),
    });
    if (res.data) {
      setWorkspaces((prev) => [...prev, { ...(res.data as Workspace), role: "owner" }]);
      router.push(`/w/${(res.data as Workspace).slug}`);
    } else if (res.error) {
      alert(res.error);
    }
  }

  if (loading) {
    return (
      <aside className="flex w-64 flex-col border-r bg-white p-4">
        <p className="text-sm text-gray-400">Loading...</p>
      </aside>
    );
  }

  return (
    <aside className="flex w-64 flex-col border-r bg-white">
      <div className="border-b p-4 space-y-2">
        <select
          className="w-full rounded border px-2 py-1 text-sm"
          value={currentSlug ?? ""}
          onChange={(e) => {
            if (e.target.value) router.push(`/w/${e.target.value}`);
          }}
        >
          <option value="">Select workspace</option>
          {workspaces.map((w) => (
            <option key={w.id} value={w.slug}>
              {w.name} ({w.role})
            </option>
          ))}
        </select>
        <button
          onClick={handleCreateWorkspace}
          className="w-full text-xs text-blue-600 hover:underline text-left"
        >
          + New workspace
        </button>
      </div>

      {currentSlug && (
        <div className="flex-1 overflow-auto p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase text-gray-400">
              Projects
            </h2>
            <button
              className="text-xs text-blue-600 hover:underline"
              onClick={() => {
                const name = prompt("Project name:");
                if (!name) return;
                const slug = name.toLowerCase().replace(/\s+/g, "-");
                api<Project>(`/api/v1/workspaces/${currentSlug}/projects`, {
                  method: "POST",
                  body: JSON.stringify({ name, slug }),
                }).then((res) => {
                  if (res.data) {
                    setProjects((prev) => [
                      ...prev,
                      { ...(res.data as Project), taskCount: 0 },
                    ]);
                  } else if (res.error) {
                    alert(res.error);
                  }
                });
              }}
            >
              + New
            </button>
          </div>
          <ul className="space-y-1">
            {projects.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/w/${currentSlug}/p/${p.id}`}
                  className="block rounded px-2 py-1 text-sm hover:bg-gray-100"
                >
                  {p.name}
                  <span className="ml-2 text-xs text-gray-400">
                    ({p.taskCount})
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {currentSlug && (
        <div className="border-t p-4">
          <button
            className="text-sm text-blue-600 hover:underline"
            onClick={() => {
              const email = prompt("Email to invite:");
              if (!email) return;
              api(`/api/v1/workspaces/${currentSlug}/members`, {
                method: "POST",
                body: JSON.stringify({ email, role: "member" }),
              }).then((res) => {
                if (res.error) alert(res.error);
                else alert("Invite sent (check console for mocked email).");
              });
            }}
          >
            + Invite member
          </button>
        </div>
      )}

      <div className="border-t p-4">
        <button
          onClick={handleLogout}
          className="text-sm text-gray-500 hover:text-red-600"
        >
          Log out
        </button>
      </div>
    </aside>
  );
}

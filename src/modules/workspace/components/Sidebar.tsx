'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface Workspace { id: string; name: string; slug: string; }
interface Project { id: string; name: string; }

interface SidebarProps {
  workspaces: Workspace[];
  projects: Project[];
  currentSlug: string;
}

export function Sidebar({ workspaces, projects, currentSlug }: SidebarProps) {
  const router = useRouter();

  function logout() {
    const rt = localStorage.getItem('refreshToken') ?? '';
    fetch('/api/v1/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: rt }) });
    localStorage.clear();
    document.cookie = 'accessToken=; path=/; max-age=0';
    router.push('/login');
  }

  return (
    <aside className="w-56 bg-gray-900 text-white flex flex-col h-full shrink-0">
      <div className="p-3 border-b border-gray-800">
        <select
          className="w-full bg-gray-800 text-white rounded px-2 py-1 text-sm"
          value={currentSlug}
          onChange={e => router.push(`/w/${e.target.value}`)}
        >
          {workspaces.map(ws => <option key={ws.id} value={ws.slug}>{ws.name}</option>)}
        </select>
      </div>
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <p className="text-xs text-gray-500 uppercase mb-2">Projects</p>
        {projects.map(p => (
          <Link key={p.id} href={`/w/${currentSlug}/p/${p.id}`}
            className="block px-2 py-1 rounded text-sm hover:bg-gray-800 truncate">
            {p.name}
          </Link>
        ))}
      </nav>
      <div className="p-3 border-t border-gray-800 space-y-2">
        <button onClick={logout} className="text-xs text-gray-400 hover:text-white">Sign out</button>
      </div>
    </aside>
  );
}

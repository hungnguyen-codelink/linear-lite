import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { NewProjectButton } from '@/modules/project/components/NewProjectButton';

interface Project { id: string; name: string; _count: { tasks: number } }

export default async function WorkspacePage({ params }: { params: { slug: string } }) {
  const token = cookies().get('accessToken')?.value;
  if (!token) redirect('/login');

  const res = await fetch(`http://localhost:3000/api/v1/workspaces/${params.slug}/projects`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!res.ok) redirect('/login');
  const { data: projects }: { data: Project[] } = await res.json();

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Projects</h1>
        <NewProjectButton slug={params.slug} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map(p => (
          <Link key={p.id} href={`/w/${params.slug}/p/${p.id}`}
            className="border rounded-lg p-4 hover:border-indigo-400 hover:shadow transition-shadow">
            <h2 className="font-semibold">{p.name}</h2>
            <p className="text-sm text-gray-500 mt-1">{p._count.tasks} tasks</p>
          </Link>
        ))}
        {projects.length === 0 && (
          <p className="text-gray-500 col-span-3">No projects yet.</p>
        )}
      </div>
    </div>
  );
}

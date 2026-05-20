import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { KanbanBoard } from '@/modules/task/components/KanbanBoard';

export default async function BoardPage({ params }: { params: { slug: string; projId: string } }) {
  const token = cookies().get('accessToken')?.value;
  if (!token) redirect('/login');

  const res = await fetch(`http://localhost:3000/api/v1/projects/${params.projId}/tasks`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!res.ok) redirect(`/w/${params.slug}`);
  const { data: tasks } = await res.json();

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-4 border-b">
        <h1 className="text-lg font-semibold">Board</h1>
      </div>
      <KanbanBoard initialTasks={tasks} projId={params.projId} />
    </div>
  );
}

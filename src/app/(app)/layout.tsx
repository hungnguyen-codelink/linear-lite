import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { Sidebar } from '@/modules/workspace/components/Sidebar';

async function fetchWithToken(url: string, token: string) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
  if (!res.ok) return null;
  const json = await res.json();
  return json.data;
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = cookies();
  const accessToken = cookieStore.get('accessToken')?.value;
  if (!accessToken) redirect('/login');

  const base = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const [me, workspaces] = await Promise.all([
    fetchWithToken(`${base}/api/v1/auth/me`, accessToken),
    fetchWithToken(`${base}/api/v1/workspaces`, accessToken),
  ]);
  if (!me) redirect('/login');

  const slug = workspaces?.[0]?.slug ?? '';
  const projects = slug
    ? await fetchWithToken(`${base}/api/v1/workspaces/${slug}/projects`, accessToken) ?? []
    : [];

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar workspaces={workspaces ?? []} projects={projects} currentSlug={slug} />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}

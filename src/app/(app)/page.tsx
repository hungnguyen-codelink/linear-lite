import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';

export default async function RootPage() {
  const token = cookies().get('accessToken')?.value;
  if (!token) redirect('/login');

  const res = await fetch('http://localhost:3000/api/v1/workspaces', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!res.ok) redirect('/login');
  const { data } = await res.json();
  if (data?.length) redirect(`/w/${data[0].slug}`);
  redirect('/create-workspace');
}

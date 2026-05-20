'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

function getToken() {
  const match = document.cookie.match(/(?:^|; )accessToken=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : localStorage.getItem('accessToken') ?? '';
}


export function NewProjectButton({ slug }: { slug: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const token = getToken();
    const res = await fetch(`/api/v1/workspaces/${slug}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { setError(json.error ?? 'Failed'); return; }
    setOpen(false);
    setName('');
    router.refresh();
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="bg-indigo-600 text-white rounded px-4 py-2 text-sm font-medium hover:bg-indigo-700"
      >
        New Project
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      {error && <span className="text-red-600 text-sm">{error}</span>}
      <input
        autoFocus
        className="border rounded px-3 py-2 text-sm"
        placeholder="Project name"
        value={name}
        onChange={e => setName(e.target.value)}
        required
      />
      <button
        type="submit"
        disabled={loading}
        className="bg-indigo-600 text-white rounded px-3 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
      >
        {loading ? 'Creating…' : 'Create'}
      </button>
      <button type="button" onClick={() => setOpen(false)} className="text-sm text-gray-500 hover:text-gray-700">
        Cancel
      </button>
    </form>
  );
}

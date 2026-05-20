'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

function getToken() {
  const match = document.cookie.match(/(?:^|; )accessToken=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : localStorage.getItem('accessToken') ?? '';
}

function toSlug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export default function CreateWorkspacePage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleNameChange(v: string) {
    setName(v);
    setSlug(toSlug(v));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const token = getToken();
    if (!token) { router.push('/login'); return; }
    const res = await fetch('/api/v1/workspaces', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name, slug }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { setError(json.error ?? 'Failed to create workspace'); return; }
    router.push(`/w/${json.data.slug}`);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded shadow w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">Create your workspace</h1>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Workspace name</label>
          <input
            className="w-full border rounded px-3 py-2 text-sm"
            placeholder="Acme Corp"
            value={name}
            onChange={e => handleNameChange(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Slug</label>
          <input
            className="w-full border rounded px-3 py-2 text-sm font-mono"
            placeholder="acme-corp"
            value={slug}
            onChange={e => setSlug(e.target.value)}
            required
          />
          <p className="text-xs text-gray-400 mt-1">URL: /w/{slug || '…'}</p>
        </div>
        <button
          className="w-full bg-indigo-600 text-white rounded px-3 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
          type="submit"
          disabled={loading}
        >
          {loading ? 'Creating…' : 'Create workspace'}
        </button>
      </form>
    </div>
  );
}

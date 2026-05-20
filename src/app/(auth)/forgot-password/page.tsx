'use client';
import { useState } from 'react';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/v1/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) { setError('Something went wrong.'); return; }
    setSent(true);
  }

  if (sent) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded shadow w-full max-w-sm text-center space-y-4">
        <p className="text-green-600 font-medium">Check your console for the reset token.</p>
        <Link href="/login" className="text-indigo-600 hover:underline text-sm">Back to login</Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded shadow w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">Reset password</h1>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <input className="w-full border rounded px-3 py-2 text-sm" type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
        <button className="w-full bg-indigo-600 text-white rounded px-3 py-2 text-sm font-medium hover:bg-indigo-700" type="submit">Send reset token</button>
        <p className="text-sm text-gray-600"><Link href="/login" className="text-indigo-600 hover:underline">Back to login</Link></p>
      </form>
    </div>
  );
}

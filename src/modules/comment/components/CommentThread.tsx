'use client';
import { useState } from 'react';

interface Comment { id: string; body: string; author: { name: string }; replies: Comment[]; }

interface CommentThreadProps {
  projId: string;
  taskId: string;
  comments: Comment[];
  token: string;
  onCommentAdded: () => void;
}

export function CommentThread({ projId, taskId, comments, token, onCommentAdded }: CommentThreadProps) {
  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');

  async function postComment(b: string, parentId?: string) {
    await fetch(`/api/v1/projects/${projId}/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ body: b, parentId }),
    });
    onCommentAdded();
  }

  return (
    <div className="space-y-3">
      {comments.map(c => (
        <div key={c.id} className="border rounded p-3">
          <p className="text-xs font-semibold text-gray-700">{c.author.name}</p>
          <p className="text-sm mt-1">{c.body}</p>
          <button className="text-xs text-indigo-600 mt-1" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>Reply</button>
          {replyTo === c.id && (
            <div className="mt-2 flex gap-2">
              <input className="flex-1 border rounded px-2 py-1 text-sm" value={replyBody} onChange={e => setReplyBody(e.target.value)} placeholder="Reply..." />
              <button className="bg-indigo-600 text-white px-3 py-1 rounded text-sm" onClick={async () => { await postComment(replyBody, c.id); setReplyBody(''); setReplyTo(null); }}>Send</button>
            </div>
          )}
          {c.replies.map(r => (
            <div key={r.id} className="ml-4 mt-2 border-l pl-3">
              <p className="text-xs font-semibold text-gray-700">{r.author.name}</p>
              <p className="text-sm">{r.body}</p>
            </div>
          ))}
        </div>
      ))}
      <div className="flex gap-2 mt-3">
        <input className="flex-1 border rounded px-2 py-1 text-sm" value={body} onChange={e => setBody(e.target.value)} placeholder="Add a comment..." />
        <button className="bg-indigo-600 text-white px-3 py-1 rounded text-sm" onClick={async () => { await postComment(body); setBody(''); }}>Send</button>
      </div>
    </div>
  );
}

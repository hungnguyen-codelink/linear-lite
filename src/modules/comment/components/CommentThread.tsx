"use client";

import { useState } from "react";
import { api } from "@/lib/api";

type Comment = {
  id: string;
  body: string;
  createdAt: string;
  author: { id: string; name: string };
  replies?: Comment[];
};

export function CommentThread({
  comments,
  projId,
  taskId,
  onUpdate,
}: {
  comments: Comment[];
  projId: string;
  taskId: string;
  onUpdate: () => void;
}) {
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [body, setBody] = useState("");

  async function handleSubmitReply(parentId: string | null) {
    if (!body.trim()) return;
    await api(`/api/v1/projects/${projId}/tasks/${taskId}/comments`, {
      method: "POST",
      body: JSON.stringify({ body: body.trim(), parentId }),
    });
    setBody("");
    setReplyTo(null);
    onUpdate();
  }

  return (
    <div className="space-y-4">
      {/* New top-level comment */}
      <div>
        <textarea
          className="w-full rounded border px-3 py-2 text-sm"
          rows={2}
          placeholder="Write a comment..."
          value={replyTo === null ? body : ""}
          onChange={(e) => {
            setBody(e.target.value);
            setReplyTo(null);
          }}
        />
        {replyTo === null && body.trim() && (
          <button
            onClick={() => handleSubmitReply(null)}
            className="mt-1 rounded bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700"
          >
            Comment
          </button>
        )}
      </div>

      {comments.map((comment) => (
        <div key={comment.id} className="border-t pt-3">
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{comment.author.name}</span>
                <span className="text-xs text-gray-400">
                  {new Date(comment.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="mt-1 text-sm text-gray-700">{comment.body}</p>
              <button
                onClick={() =>
                  setReplyTo(replyTo === comment.id ? null : comment.id)
                }
                className="mt-1 text-xs text-blue-600 hover:underline"
              >
                Reply
              </button>

              {/* Reply form */}
              {replyTo === comment.id && (
                <div className="mt-2">
                  <textarea
                    className="w-full rounded border px-3 py-2 text-sm"
                    rows={2}
                    placeholder="Write a reply..."
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                  />
                  <button
                    onClick={() => handleSubmitReply(comment.id)}
                    className="mt-1 rounded bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700"
                  >
                    Reply
                  </button>
                </div>
              )}

              {/* Child replies */}
              {comment.replies && comment.replies.length > 0 && (
                <div className="ml-6 mt-2 space-y-2 border-l-2 border-gray-200 pl-3">
                  {comment.replies.map((reply) => (
                    <div key={reply.id}>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          {reply.author.name}
                        </span>
                        <span className="text-xs text-gray-400">
                          {new Date(reply.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700">{reply.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

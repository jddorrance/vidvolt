"use client";

import { useState } from "react";
import { formatDateRelative } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface Comment {
  id: string;
  body: string;
  isInternal: boolean;
  createdAt: Date | string;
  user: { id: string; name: string; role: string };
}

interface CommentThreadProps {
  projectId: string;
  comments: Comment[];
  currentUserId: string;
  currentUserRole: "admin" | "client";
  projectStatus: string;
  deliverableId?: string;
  onCommentAdded?: (comment: Comment) => void;
}

export function CommentThread({
  projectId,
  comments,
  currentUserId,
  currentUserRole,
  projectStatus,
  deliverableId,
  onCommentAdded,
}: CommentThreadProps) {
  const [body, setBody] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canComment = projectStatus !== "completed" && projectStatus !== "cancelled";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/projects/${projectId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: body.trim(), deliverableId, isInternal }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Failed to post comment");
        return;
      }

      const comment = await res.json();
      setBody("");
      onCommentAdded?.(comment);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Comment list */}
      {comments.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-6">No comments yet.</p>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => {
            const isOwn = comment.user.id === currentUserId;
            const isAdminComment = comment.user.role === "admin";

            return (
              <div
                key={comment.id}
                className={cn(
                  "flex gap-3",
                  comment.isInternal && "opacity-75"
                )}
              >
                {/* Avatar */}
                <div
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    isAdminComment
                      ? "bg-brand-100 text-brand-700"
                      : "bg-gray-100 text-gray-700"
                  )}
                >
                  {comment.user.name.charAt(0).toUpperCase()}
                </div>

                {/* Bubble */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-xs font-semibold text-gray-900">{comment.user.name}</span>
                    {isAdminComment && (
                      <span className="text-[10px] font-medium text-brand-600 uppercase tracking-wider">
                        VideoVolt
                      </span>
                    )}
                    {comment.isInternal && (
                      <span className="text-[10px] font-medium text-amber-600 uppercase tracking-wider">
                        Internal
                      </span>
                    )}
                    <span className="text-xs text-gray-400">{formatDateRelative(comment.createdAt)}</span>
                  </div>
                  <div
                    className={cn(
                      "rounded-xl px-4 py-2.5 text-sm text-gray-800",
                      isOwn ? "bg-brand-50" : "bg-gray-50",
                      comment.isInternal && "border border-amber-200 bg-amber-50"
                    )}
                  >
                    {comment.body}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Compose */}
      {canComment && (
        <form onSubmit={handleSubmit} className="space-y-3 border-t border-gray-100 pt-4">
          <Textarea
            placeholder="Add a comment..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex items-center justify-between">
            {currentUserRole === "admin" && (
              <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isInternal}
                  onChange={(e) => setIsInternal(e.target.checked)}
                  className="rounded border-gray-300"
                />
                Internal note (hidden from client)
              </label>
            )}
            <Button
              type="submit"
              size="sm"
              loading={submitting}
              disabled={!body.trim()}
              className="ml-auto"
            >
              Post comment
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

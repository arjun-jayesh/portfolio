import { useEffect, useMemo, useState } from "preact/hooks";
import type { BlogComment } from "../../lib/blog/types";

interface CommentsSectionProps {
  postSlug: string;
  initialComments?: BlogComment[];
}

export default function CommentsSection({
  postSlug,
  initialComments = [],
}: CommentsSectionProps) {
  const [comments, setComments] = useState<BlogComment[]>(initialComments);
  const [loading, setLoading] = useState(initialComments.length === 0);
  const [error, setError] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [authorEmail, setAuthorEmail] = useState("");
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");

  async function fetchComments() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/blog/comments?slug=${encodeURIComponent(postSlug)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load comments");
      setComments(data.comments || []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unable to fetch comments");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchComments();
  }, [postSlug]);

  const threaded = useMemo(() => {
    const roots = comments.filter((c) => !c.parent_id);
    const byParent = new Map<string, BlogComment[]>();
    for (const c of comments) {
      if (c.parent_id) {
        const list = byParent.get(c.parent_id) || [];
        list.push(c);
        byParent.set(c.parent_id, list);
      }
    }
    return roots.map((r) => ({ ...r, replies: byParent.get(r.id) || [] }));
  }, [comments]);

  async function handleSubmit(e: Event) {
    e.preventDefault();
    if (!authorName.trim() || !body.trim() || submitting) return;

    setSubmitting(true);
    setFeedback("");
    setError("");

    try {
      const res = await fetch("/api/blog/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          post_slug: postSlug,
          parent_id: replyTo,
          author_name: authorName.trim(),
          author_email: authorEmail.trim() || null,
          body: body.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit comment");

      if (data.comment) {
        setComments((prev) => [data.comment, ...prev]);
      }
      setBody("");
      setReplyTo(null);
      setFeedback("COMMENT LOGGED // PENDING MODERATION APPROVAL.");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Submission failed. Please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCommentLike(id: string) {
    setComments((prev) =>
      prev.map((c) => (c.id === id ? { ...c, likes: (c.likes || 0) + 1 } : c))
    );
    try {
      await fetch("/api/blog/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId: id, delta: 1 }),
      });
    } catch {
      // Ignore
    }
  }

  return (
    <section id="comments" aria-label="Discussion Thread" class="my-12 border border-[#2B2B2B] bg-[#171717]">
      {/* Header */}
      <div class="px-6 py-4 border-b border-[#2B2B2B] flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <span class="w-2 h-2 bg-[#D9261C]" />
          <h2 class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] font-semibold">
            DISCUSSION THREAD ({comments.length})
          </h2>
        </div>
        <span class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985]">
          NO ACCOUNT REQUIRED
        </span>
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} class="p-6 border-b border-[#2B2B2B] bg-[#111111]/50 space-y-4">
        {replyTo && (
          <div class="flex items-center justify-between px-3 py-2 bg-[#171717] border border-[#D9261C] font-mono text-[10px] uppercase tracking-[1.2px] text-[#F4F3EF]">
            <span>REPLYING TO THREAD COMMENT</span>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              class="text-[#D9261C] cursor-pointer"
            >
              CANCEL ×
            </button>
          </div>
        )}

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={authorName}
            onInput={(e) => setAuthorName((e.target as HTMLInputElement).value)}
            placeholder="YOUR NAME *"
            aria-label="Your name"
            class="bg-[#111111] border border-[#2B2B2B] focus:border-[#D9261C] focus:outline-none px-3.5 py-2.5 font-mono text-xs text-[#F4F3EF] placeholder:text-[#8A8985]"
          />
          <input
            type="email"
            value={authorEmail}
            onInput={(e) => setAuthorEmail((e.target as HTMLInputElement).value)}
            placeholder="EMAIL (OPTIONAL, NOT PUBLISHED)"
            aria-label="Your email"
            class="bg-[#111111] border border-[#2B2B2B] focus:border-[#D9261C] focus:outline-none px-3.5 py-2.5 font-mono text-xs text-[#F4F3EF] placeholder:text-[#8A8985]"
          />
        </div>

        <textarea
          required
          rows={3}
          value={body}
          onInput={(e) => setBody((e.target as HTMLTextAreaElement).value)}
          placeholder="SHARE TECHNICAL FEEDBACK OR QUESTIONS..."
          aria-label="Comment body"
          class="w-full bg-[#111111] border border-[#2B2B2B] focus:border-[#D9261C] focus:outline-none p-3.5 text-sm text-[#F4F3EF] placeholder:text-[#8A8985]"
        />

        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            {feedback && (
              <span class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#F4F3EF]">
                {feedback}
              </span>
            )}
            {error && (
              <span class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#D9261C]">
                {error}
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            class="px-5 py-2.5 bg-[#D9261C] hover:bg-[#B81D14] disabled:opacity-50 text-[#F4F3EF] font-mono text-[11px] uppercase tracking-[1.2px] font-semibold transition-colors cursor-pointer"
          >
            {submitting ? "POSTING..." : "POST COMMENT →"}
          </button>
        </div>
      </form>

      {/* Comments List */}
      <div class="p-6">
        {loading ? (
          <div class="space-y-4 animate-pulse">
            <div class="h-16 bg-[#242424]" />
            <div class="h-16 bg-[#242424]" />
          </div>
        ) : error && comments.length === 0 ? (
          <div class="p-6 border border-[#D9261C] bg-[#111111] flex items-center justify-between">
            <span class="font-mono text-xs text-[#D9261C]">{error}</span>
            <button
              type="button"
              onClick={fetchComments}
              class="px-3 py-1.5 border border-[#D9261C] text-[#F4F3EF] font-mono text-[10px] uppercase cursor-pointer"
            >
              RETRY
            </button>
          </div>
        ) : threaded.length === 0 ? (
          <div class="py-10 text-center space-y-2">
            <div class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#8A8985]">
              JOIN THE CONVERSATION
            </div>
            <p class="text-sm text-[#8A8985]">
              Share your thoughts or ask a question below.
            </p>
          </div>
        ) : (
          <div class="space-y-5">
            {threaded.map((comment) => (
              <div
                key={comment.id}
                class={`border border-[#2B2B2B] bg-[#111111] p-4 ${
                  comment.status === "pending" ? "opacity-65" : ""
                }`}
              >
                <div class="flex items-center justify-between gap-2 mb-2">
                  <div class="flex items-center gap-2">
                    <span class="w-6 h-6 bg-[#242424] border border-[#2B2B2B] flex items-center justify-center font-mono text-[10px] text-[#F4F3EF] uppercase">
                      {comment.author_name.slice(0, 1)}
                    </span>
                    <span class="text-xs font-bold text-[#F4F3EF]">
                      {comment.author_name}
                    </span>
                    {comment.is_author && (
                      <span class="px-1.5 py-0.5 bg-[#D9261C] text-[#F4F3EF] font-mono text-[9px] uppercase tracking-[1px]">
                        AUTHOR
                      </span>
                    )}
                    {comment.status === "pending" && (
                      <span class="px-1.5 py-0.5 border border-[#8A8985] text-[#8A8985] font-mono text-[9px] uppercase tracking-[1px]">
                        PENDING
                      </span>
                    )}
                  </div>
                  <span class="font-mono text-[10px] text-[#8A8985] tabular-nums">
                    {new Date(comment.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>

                <p class="text-sm text-[#F4F3EF]/85 leading-relaxed mb-3 whitespace-pre-wrap">
                  {comment.body}
                </p>

                <div class="flex items-center gap-4 font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985]">
                  <button
                    type="button"
                    onClick={() => handleCommentLike(comment.id)}
                    class="hover:text-[#D9261C] transition-colors cursor-pointer tabular-nums"
                  >
                    ♡ {comment.likes || 0}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplyTo(comment.id)}
                    class="hover:text-[#F4F3EF] transition-colors cursor-pointer"
                  >
                    ↩ REPLY
                  </button>
                </div>

                {/* 1-Level Nested Replies */}
                {comment.replies && comment.replies.length > 0 && (
                  <div class="mt-4 pl-4 border-l-2 border-[#D9261C] space-y-3">
                    {comment.replies.map((reply) => (
                      <div key={reply.id} class="bg-[#171717] border border-[#2B2B2B] p-3">
                        <div class="flex items-center justify-between gap-2 mb-1.5">
                          <div class="flex items-center gap-2">
                            <span class="text-xs font-bold text-[#F4F3EF]">
                              {reply.author_name}
                            </span>
                            {reply.is_author && (
                              <span class="px-1.5 py-0.5 bg-[#D9261C] text-[#F4F3EF] font-mono text-[9px] uppercase">
                                AUTHOR
                              </span>
                            )}
                          </div>
                          <span class="font-mono text-[10px] text-[#8A8985] tabular-nums">
                            {new Date(reply.created_at).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })}
                          </span>
                        </div>
                        <p class="text-xs sm:text-sm text-[#F4F3EF]/85 leading-relaxed">
                          {reply.body}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

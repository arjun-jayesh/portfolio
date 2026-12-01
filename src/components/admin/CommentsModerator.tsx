import { useEffect, useState } from "preact/hooks";
import type { BlogComment, CommentStatus } from "../../lib/blog/types";

export default function CommentsModerator() {
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [filter, setFilter] = useState<CommentStatus | "all">("pending");
  const [loading, setLoading] = useState(true);
  const [replyTarget, setReplyTarget] = useState<BlogComment | null>(null);
  const [replyBody, setReplyBody] = useState("");

  async function loadComments() {
    setLoading(true);
    try {
      const res = await fetch(`/api/blog/comments?admin=1&status=${filter}`);
      const data = await res.json();
      setComments(data.comments || []);
    } catch {
      setComments([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadComments();
  }, [filter]);

  async function moderate(id: string, status: CommentStatus) {
    await fetch("/api/blog/comments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    loadComments();
  }

  async function bulkApprove() {
    const ids = comments.filter((c) => c.status === "pending").map((c) => c.id);
    if (!ids.length) return;
    await fetch("/api/blog/comments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids, status: "approved" }),
    });
    loadComments();
  }

  async function deleteComment(id: string) {
    await fetch(`/api/blog/comments?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    loadComments();
  }

  async function sendAuthorReply(e: Event) {
    e.preventDefault();
    if (!replyTarget || !replyBody.trim()) return;
    await fetch("/api/blog/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        post_slug: replyTarget.post_slug,
        parent_id: replyTarget.id,
        author_name: "Arjun Jayesh",
        is_author: true,
        body: replyBody.trim(),
      }),
    });
    setReplyTarget(null);
    setReplyBody("");
    loadComments();
  }

  return (
    <div class="border border-[#2B2B2B] bg-[#171717]">
      <div class="px-5 py-4 border-b border-[#2B2B2B] flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          {(["pending", "approved", "spam", "all"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              class={`px-3 py-1.5 border font-mono text-[10px] uppercase tracking-[1.2px] cursor-pointer ${
                filter === tab
                  ? "bg-[#D9261C] border-[#D9261C] text-[#F4F3EF]"
                  : "bg-[#111111] border-[#2B2B2B] text-[#8A8985]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {filter === "pending" && comments.length > 0 && (
          <button
            type="button"
            onClick={bulkApprove}
            class="px-3.5 py-1.5 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[10px] uppercase text-[#F4F3EF] cursor-pointer"
          >
            APPROVE ALL PENDING
          </button>
        )}
      </div>

      {replyTarget && (
        <form onSubmit={sendAuthorReply} class="p-4 border-b border-[#2B2B2B] bg-[#111111] space-y-3">
          <div class="flex items-center justify-between font-mono text-[10px] uppercase text-[#D9261C]">
            <span>REPLYING AS AUTHOR TO {replyTarget.author_name}</span>
            <button type="button" onClick={() => setReplyTarget(null)} class="cursor-pointer">
              CANCEL ×
            </button>
          </div>
          <textarea
            rows={2}
            value={replyBody}
            onInput={(e) => setReplyBody((e.target as HTMLTextAreaElement).value)}
            placeholder="Write official author response..."
            class="w-full bg-[#171717] border border-[#2B2B2B] p-2.5 text-xs text-[#F4F3EF]"
          />
          <button
            type="submit"
            class="px-4 py-1.5 bg-[#D9261C] text-[#F4F3EF] font-mono text-[10px] uppercase cursor-pointer"
          >
            POST AUTHOR REPLY
          </button>
        </form>
      )}

      <div class="divide-y divide-[#2B2B2B]">
        {loading ? (
          <div class="p-6 font-mono text-xs text-[#8A8985]">LOADING COMMENTS...</div>
        ) : comments.length === 0 ? (
          <div class="p-8 text-center font-mono text-xs text-[#8A8985]">
            NO COMMENTS IN {filter.toUpperCase()} QUEUE.
          </div>
        ) : (
          comments.map((c) => (
            <div key={c.id} class="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div class="space-y-1">
                <div class="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase text-[#8A8985]">
                  <span class="text-[#F4F3EF] font-bold">{c.author_name}</span>
                  <span>ON</span>
                  <span class="text-[#D9261C]">/blog/{c.post_slug}</span>
                  <span>·</span>
                  <span>{c.status}</span>
                </div>
                <p class="text-sm text-[#F4F3EF]/85">{c.body}</p>
              </div>

              <div class="flex items-center gap-2 shrink-0 font-mono text-[10px] uppercase">
                {c.status !== "approved" && (
                  <button
                    type="button"
                    onClick={() => moderate(c.id, "approved")}
                    class="px-2.5 py-1.5 bg-[#111111] border border-[#2B2B2B] hover:border-[#F4F3EF] text-[#F4F3EF] cursor-pointer"
                  >
                    APPROVE
                  </button>
                )}
                {c.status !== "spam" && (
                  <button
                    type="button"
                    onClick={() => moderate(c.id, "spam")}
                    class="px-2.5 py-1.5 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] text-[#8A8985] cursor-pointer"
                  >
                    SPAM
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReplyTarget(c)}
                  class="px-2.5 py-1.5 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] text-[#F4F3EF] cursor-pointer"
                >
                  REPLY
                </button>
                <button
                  type="button"
                  onClick={() => deleteComment(c.id)}
                  class="px-2.5 py-1.5 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] text-[#D9261C] cursor-pointer"
                >
                  DELETE
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

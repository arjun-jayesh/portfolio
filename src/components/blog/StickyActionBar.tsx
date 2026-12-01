import { useState } from "preact/hooks";

interface StickyActionBarProps {
  slug: string;
  initialLikes: number;
  commentCount: number;
}

export default function StickyActionBar({
  slug,
  initialLikes,
  commentCount,
}: StickyActionBarProps) {
  const [likes, setLikes] = useState(initialLikes || 0);
  const [liked, setLiked] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [likeError, setLikeError] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  async function toggleLike() {
    if (isLoading) return;
    const next = !liked;
    setIsLoading(true);
    setLikeError(false);
    setLiked(next);
    setLikes((p) => Math.max(0, p + (next ? 1 : -1)));
    try {
      const res = await fetch("/api/blog/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, delta: next ? 1 : -1 }),
      });
      if (!res.ok) throw new Error("Like failed");
    } catch {
      setLiked(!next);
      setLikes((p) => Math.max(0, p + (next ? -1 : 1)));
      setLikeError(true);
    } finally {
      setIsLoading(false);
    }
  }

  function scrollToSection(id: string) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <aside
      aria-label="Article Quick Actions"
      class="hidden xl:flex flex-col gap-2 sticky top-32 w-14 shrink-0"
    >
      <button
        type="button"
        onClick={() => scrollToSection("toc")}
        title="Jump to Summary / TOC"
        aria-label="Jump to Table of Contents"
        class="w-12 h-14 bg-[#171717] border border-[#2B2B2B] hover:border-[#D9261C] text-[#F4F3EF] hover:text-[#D9261C] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
          <path stroke-linecap="square" d="M4 6h16M4 12h10M4 18h14" />
        </svg>
        <span class="font-mono text-[9px] uppercase tracking-[1px] text-[#8A8985]">TOC</span>
      </button>

      <button
        type="button"
        onClick={toggleLike}
        title="Like article"
        aria-label="Like article"
        class={`w-12 h-14 bg-[#171717] border flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer tabular-nums ${
          liked
            ? "border-[#D9261C] text-[#D9261C]"
            : "border-[#2B2B2B] hover:border-[#D9261C] text-[#F4F3EF]"
        }`}
      >
        <svg class="w-4 h-4" fill={liked ? "currentColor" : "none"} stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
          <path stroke-linecap="square" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
        <span class="font-mono text-[9px] text-[#8A8985]">{likeError ? "RETRY" : likes}</span>
      </button>

      <button
        type="button"
        onClick={() => setBookmarked(!bookmarked)}
        title="Bookmark article"
        aria-label="Bookmark article"
        class={`w-12 h-14 bg-[#171717] border flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
          bookmarked
            ? "border-[#D9261C] text-[#D9261C]"
            : "border-[#2B2B2B] hover:border-[#D9261C] text-[#F4F3EF]"
        }`}
      >
        <svg class="w-4 h-4" fill={bookmarked ? "currentColor" : "none"} stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
          <path stroke-linecap="square" d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
        <span class="font-mono text-[9px] uppercase tracking-[1px] text-[#8A8985]">SAVE</span>
      </button>

      <button
        type="button"
        onClick={() => scrollToSection("comments")}
        title="Jump to Discussion Thread"
        aria-label="Jump to Comments"
        class="w-12 h-14 bg-[#171717] border border-[#2B2B2B] hover:border-[#D9261C] text-[#F4F3EF] hover:text-[#D9261C] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer tabular-nums"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
          <path stroke-linecap="square" d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span class="font-mono text-[9px] text-[#8A8985]">{commentCount}</span>
      </button>
    </aside>
  );
}

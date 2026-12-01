import { useState } from "preact/hooks";

interface SocialShareBarProps {
  slug: string;
  title: string;
  tags: string[];
  initialLikes: number;
}

export default function SocialShareBar({
  slug,
  title,
  tags,
  initialLikes,
}: SocialShareBarProps) {
  const [likes, setLikes] = useState(initialLikes || 0);
  const [liked, setLiked] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [likeError, setLikeError] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleLike() {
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

  function copyLink() {
    const url = `${window.location.origin}/blog/${slug}`;
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const shareUrl = `https://kinbosoft.com/blog/${slug}`;
  const xHref = `https://x.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(shareUrl)}`;
  const liHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
  const waHref = `https://wa.me/?text=${encodeURIComponent(`${title} - ${shareUrl}`)}`;

  return (
    <div class="my-10 py-6 border-y border-[#2B2B2B] space-y-5">
      {/* Tags */}
      {tags && tags.length > 0 && (
        <div class="flex flex-wrap items-center gap-2">
          <span class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] mr-1">
            TAGS:
          </span>
          {tags.map((tag) => (
            <a
              key={tag}
              href={`/blog?category=${encodeURIComponent(tag)}`}
              class="px-2.5 py-1 bg-[#171717] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[10px] uppercase tracking-[1.2px] text-[#F4F3EF] transition-colors"
            >
              #{tag}
            </a>
          ))}
        </div>
      )}

      {/* Action Buttons */}
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLike}
            class={`px-3.5 py-2 border font-mono text-[11px] uppercase tracking-[1.2px] inline-flex items-center gap-2 transition-colors cursor-pointer tabular-nums ${
              liked
                ? "bg-[#D9261C] border-[#D9261C] text-[#F4F3EF]"
                : "bg-[#171717] border-[#2B2B2B] hover:border-[#D9261C] text-[#F4F3EF]"
            }`}
          >
            <span>{likeError ? "RETRY LIKE" : "♡ LIKE"}</span>
            <span>({likes})</span>
          </button>

          <button
            type="button"
            onClick={copyLink}
            class="px-3.5 py-2 bg-[#171717] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] transition-colors cursor-pointer"
          >
            {copied ? "✓ COPIED LINK" : "COPY LINK"}
          </button>

          <a
            href={xHref}
            target="_blank"
            rel="noopener noreferrer"
            class="px-3.5 py-2 bg-[#171717] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] transition-colors"
          >
            SHARE X
          </a>

          <a
            href={liHref}
            target="_blank"
            rel="noopener noreferrer"
            class="px-3.5 py-2 bg-[#171717] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] transition-colors"
          >
            LINKEDIN
          </a>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            class="px-3.5 py-2 bg-[#171717] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] transition-colors"
          >
            WHATSAPP
          </a>
        </div>

        <a
          href="/blog/feed.xml"
          class="px-3.5 py-2 bg-[#171717] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[11px] uppercase tracking-[1.2px] text-[#D9261C] transition-colors"
        >
          + RSS SUBSCRIBE
        </a>
      </div>
    </div>
  );
}

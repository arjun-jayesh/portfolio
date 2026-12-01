import { useState } from "preact/hooks";
import type { BlogPost } from "../../lib/blog/types";
import { getBlogCoverImage } from "../../lib/blog/coverFallback";

interface PostCardProps {
  post: BlogPost;
  variant?: "large" | "medium" | "compact";
}

export function PostCardSkeleton({ variant = "medium" }: { variant?: "large" | "medium" | "compact" }) {
  if (variant === "compact") {
    return (
      <div class="flex items-start gap-3 p-3 bg-[#171717] border border-[#2B2B2B] animate-pulse">
        <div class="w-16 h-16 bg-[#242424] shrink-0" />
        <div class="flex-1 space-y-2">
          <div class="h-3.5 bg-[#242424] w-4/5" />
          <div class="h-3 bg-[#242424] w-1/2" />
        </div>
      </div>
    );
  }
  return (
    <div class="bg-[#171717] border border-[#2B2B2B] animate-pulse flex flex-col">
      <div class={variant === "large" ? "h-64 bg-[#242424]" : "h-44 bg-[#242424]"} />
      <div class="p-5 space-y-3">
        <div class="h-3 bg-[#242424] w-1/3" />
        <div class="h-5 bg-[#242424] w-5/6" />
        <div class="h-3.5 bg-[#242424] w-full" />
      </div>
    </div>
  );
}

export default function PostCard({ post, variant = "medium" }: PostCardProps) {
  const [likes, setLikes] = useState(post.likes || 0);
  const [liked, setLiked] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [likeError, setLikeError] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleLike(e: Event) {
    e.preventDefault();
    e.stopPropagation();
    if (isLoading) return;
    const nextLiked = !liked;
    setIsLoading(true);
    setLikeError(false);
    setLiked(nextLiked);
    setLikes((prev) => Math.max(0, prev + (nextLiked ? 1 : -1)));
    try {
      const res = await fetch("/api/blog/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: post.slug, delta: nextLiked ? 1 : -1 }),
      });
      if (!res.ok) throw new Error("Like failed");
    } catch {
      setLiked(!nextLiked);
      setLikes((prev) => Math.max(0, prev + (nextLiked ? -1 : 1)));
      setLikeError(true);
    } finally {
      setIsLoading(false);
    }
  }

  function handleShare(e: Event) {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/blog/${post.slug}`;
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  if (variant === "compact") {
    return (
      <a
        href={`/blog/${post.slug}`}
        class="group flex items-start gap-3 p-3 bg-[#171717] border border-[#2B2B2B] hover:border-[#D9261C] transition-colors focus:outline-none focus:ring-2 focus:ring-[#D9261C]"
      >
        <div class="w-16 h-16 shrink-0 bg-[#111111] border border-[#2B2B2B] overflow-hidden flex items-center justify-center">
          <img
            src={getBlogCoverImage(post)}
            alt={post.title}
            loading="lazy"
            class="w-full h-full object-cover"
          />
        </div>
        <div class="min-w-0 flex-1">
          <h4 class="text-sm font-bold text-[#F4F3EF] group-hover:text-[#D9261C] transition-colors line-clamp-2 leading-snug tracking-[-0.3px]">
            {post.title}
          </h4>
          <div class="mt-1.5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] tabular-nums">
            <span>{post.date}</span>
            <span>·</span>
            <span>{post.views} VIEWS</span>
          </div>
        </div>
      </a>
    );
  }

  const isLarge = variant === "large";

  return (
    <article class="bg-[#171717] border border-[#2B2B2B] hover:border-[#D9261C] transition-colors flex flex-col justify-between group">
      <div>
        {/* Cover Image */}
        <a href={`/blog/${post.slug}`} class="block relative overflow-hidden bg-[#111111] border-b border-[#2B2B2B]">
          <img
            src={getBlogCoverImage(post)}
            alt={post.title}
            loading="lazy"
            class={`w-full object-cover transition-transform duration-500 group-hover:scale-[1.02] ${
              isLarge ? "h-64 sm:h-80" : "h-44 sm:h-48"
            }`}
          />

          {/* Top-left Category Tag */}
          <span class="absolute top-3 left-3 px-2.5 py-1 bg-[#111111]/95 border border-[#2B2B2B] font-mono text-[10px] uppercase tracking-[1.2px] text-[#D9261C]">
            {post.category}
            {post.subcategory ? ` / ${post.subcategory}` : ""}
          </span>
        </a>

        {/* Content Body */}
        <div class={isLarge ? "p-6" : "p-5"}>
          <div class="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] mb-3 tabular-nums">
            <span>{post.date}</span>
            <span>·</span>
            <span>{post.read_time} MIN READ</span>
            <span>·</span>
            <span>{post.views} VIEWS</span>
          </div>

          <h2
            class={`font-bold text-[#F4F3EF] group-hover:text-[#D9261C] transition-colors leading-snug tracking-[-0.5px] mb-3 ${
              isLarge ? "text-2xl sm:text-3xl" : "text-lg sm:text-xl line-clamp-2"
            }`}
          >
            <a href={`/blog/${post.slug}`} class="focus:outline-none focus:underline">
              {post.title}
            </a>
          </h2>

          <p
            class={`text-[#F4F3EF]/75 leading-relaxed ${
              isLarge ? "text-sm sm:text-base line-clamp-3" : "text-xs sm:text-sm line-clamp-2"
            }`}
          >
            {post.excerpt}
          </p>
        </div>
      </div>

      {/* Footer Action Bar */}
      <div class="px-5 py-3 border-t border-[#2B2B2B] flex items-center justify-between gap-3 bg-[#111111]/40">
        <a
          href={`/blog/${post.slug}`}
          class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] hover:text-[#D9261C] transition-colors inline-flex items-center gap-1.5"
        >
          <span>READ ARTICLE</span>
          <span>→</span>
        </a>

        <div class="flex items-center gap-3 font-mono text-[11px] text-[#8A8985] tabular-nums">
          <button
            type="button"
            onClick={handleLike}
            title={likeError ? "Retry like" : "Like article"}
            aria-label="Like article"
            class={`inline-flex items-center gap-1 transition-colors cursor-pointer ${
              likeError ? "text-[#D9261C] underline" : liked ? "text-[#D9261C]" : "hover:text-[#F4F3EF]"
            }`}
          >
            <svg class="w-3.5 h-3.5" fill={liked ? "currentColor" : "none"} stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
              <path stroke-linecap="square" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
            <span>{likes}</span>
          </button>

          <a
            href={`/blog/${post.slug}#comments`}
            aria-label="Jump to comments"
            class="inline-flex items-center gap-1 hover:text-[#F4F3EF] transition-colors"
          >
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
              <path stroke-linecap="square" d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span>{post.comment_count ?? 0}</span>
          </a>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Copy article link"
            class="inline-flex items-center gap-1 hover:text-[#F4F3EF] transition-colors cursor-pointer"
          >
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
              <path stroke-linecap="square" d="M4 12v8h16v-8M16 6l-4-4-4 4M12 2v13" />
            </svg>
            <span class="text-[10px] uppercase">{copied ? "COPIED" : "SHARE"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

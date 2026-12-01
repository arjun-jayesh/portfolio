import type { BlogPost } from "../../lib/blog/types";
import { getBlogCoverImage } from "../../lib/blog/coverFallback";

interface RecommendedGridProps {
  posts: BlogPost[];
  title?: string;
}

export default function RecommendedGrid({
  posts,
  title = "RECOMMENDED READING",
}: RecommendedGridProps) {
  if (posts.length === 0) return null;

  return (
    <section aria-label={title} class="w-full pt-8 border-t border-[#2B2B2B]">
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2">
          <span class="w-2 h-2 bg-[#D9261C]" />
          <h2 class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] font-semibold">
            {title}
          </h2>
        </div>
        <span class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] tabular-nums">
          {posts.length} SELECTED
        </span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {posts.slice(0, 8).map((post) => (
          <a
            key={post.slug}
            href={`/blog/${post.slug}`}
            class="bg-[#171717] border border-[#2B2B2B] hover:border-[#D9261C] transition-colors group flex flex-col"
          >
            <div class="aspect-video bg-[#111111] border-b border-[#2B2B2B] overflow-hidden flex items-center justify-center">
              <img
                src={getBlogCoverImage(post)}
                alt={post.title}
                loading="lazy"
                class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
              />
            </div>
            <div class="p-4 flex-1 flex flex-col justify-between">
              <h3 class="text-sm font-bold text-[#F4F3EF] group-hover:text-[#D9261C] transition-colors line-clamp-2 leading-snug tracking-[-0.3px] mb-3">
                {post.title}
              </h3>
              <div class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] flex items-center justify-between tabular-nums">
                <span>{post.category}</span>
                <span>{post.date}</span>
              </div>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

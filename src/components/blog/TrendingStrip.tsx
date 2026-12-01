import type { BlogPost } from "../../lib/blog/types";
import { getBlogCoverImage } from "../../lib/blog/coverFallback";

interface TrendingStripProps {
  posts: BlogPost[];
}

export default function TrendingStrip({ posts }: TrendingStripProps) {
  const trending = [...posts]
    .sort((a, b) => (b.views || 0) - (a.views || 0) || new Date(b.rawDate).getTime() - new Date(a.rawDate).getTime())
    .slice(0, 6);

  if (trending.length === 0) return null;

  return (
    <section aria-label="Trending Posts" class="w-full">
      <div class="flex items-center justify-between mb-4">
        <div class="flex items-center gap-2">
          <span class="w-2 h-2 bg-[#D9261C]" />
          <h2 class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] font-semibold">
            TRENDING
          </h2>
        </div>
        <span class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985]">
          SCROLL →
        </span>
      </div>

      <div class="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory">
        {trending.map((post, idx) => (
          <a
            key={post.slug}
            href={`/blog/${post.slug}`}
            class="snap-start shrink-0 w-[270px] sm:w-[290px] bg-[#171717] border border-[#2B2B2B] hover:border-[#D9261C] hover:border-l-2 transition-colors group flex flex-col"
          >
            <div class="relative aspect-video bg-[#111111] border-b border-[#2B2B2B] overflow-hidden">
              <img
                src={getBlogCoverImage(post)}
                alt={post.title}
                loading="lazy"
                class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
              />
              <span class="absolute top-2 left-2 px-2 py-0.5 bg-[#111111]/95 border border-[#2B2B2B] font-mono text-[10px] uppercase tracking-[1.2px] text-[#F4F3EF] tabular-nums">
                #{idx + 1}
              </span>
            </div>

            <div class="p-4 flex-1 flex flex-col justify-between">
              <div>
                <span class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#D9261C] block mb-1.5">
                  {post.category}
                </span>
                <h3 class="text-sm font-bold text-[#F4F3EF] group-hover:text-[#D9261C] transition-colors line-clamp-2 leading-snug tracking-[-0.3px]">
                  {post.title}
                </h3>
              </div>

              <div class="mt-3 pt-2.5 border-t border-[#2B2B2B] flex items-center justify-between font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] tabular-nums">
                <span>{post.date}</span>
                <span>{post.views} VIEWS</span>
              </div>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

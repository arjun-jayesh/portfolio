import type { BlogPost } from "../../lib/blog/types";
import { getBlogCoverImage } from "../../lib/blog/coverFallback";

interface HorizontalBlogStackProps {
  posts: BlogPost[];
  title?: string;
}

export default function HorizontalBlogStack({
  posts,
  title = "MORE STORIES",
}: HorizontalBlogStackProps) {
  if (posts.length === 0) return null;

  return (
    <section aria-label={title} class="my-8 border border-[#2B2B2B] bg-[#171717] p-5 relative">
      <div class="flex items-center justify-between mb-4 pb-3 border-b border-[#2B2B2B]">
        <span class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#D9261C] font-semibold">
          {title}
        </span>
        <span class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] tabular-nums">
          {posts.length} ITEMS · HORIZONTAL STACK →
        </span>
      </div>

      <div class="relative">
        <div class="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory">
          {posts.map((post) => (
            <a
              key={post.slug}
              href={`/blog/${post.slug}`}
              class="snap-start shrink-0 w-[200px] sm:w-[220px] bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] transition-colors group flex flex-col"
            >
              <div class="aspect-square bg-[#171717] border-b border-[#2B2B2B] overflow-hidden flex items-center justify-center">
                <img
                  src={getBlogCoverImage(post)}
                  alt={post.title}
                  loading="lazy"
                  class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div class="p-3">
                <span class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] block mb-1">
                  {post.read_time} MIN READ
                </span>
                <h4 class="text-sm font-bold text-[#F4F3EF] group-hover:text-[#D9261C] transition-colors line-clamp-2 leading-snug tracking-[-0.3px]">
                  {post.title}
                </h4>
              </div>
            </a>
          ))}
        </div>
        <div class="hidden sm:block pointer-events-none absolute top-0 right-0 bottom-2 w-12 bg-gradient-to-l from-[#171717] to-transparent" />
      </div>
    </section>
  );
}

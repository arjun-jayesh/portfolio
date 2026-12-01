import { useState } from "preact/hooks";
import type { BlogPost, CategoryNode } from "../../lib/blog/types";
import PostCard from "./PostCard";

interface BlogSidebarProps {
  categories: CategoryNode[];
  activeCategory: string;
  onSelectCategory?: (cat: string) => void;
  trendingPosts: BlogPost[];
}

function CategoryTreeItem({
  node,
  depth = 0,
  activeCategory,
  onSelectCategory,
}: {
  node: CategoryNode;
  depth?: number;
  activeCategory: string;
  onSelectCategory?: (cat: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children && node.children.length > 0;
  const isActive = activeCategory.toLowerCase() === node.name.toLowerCase();

  return (
    <div>
      <div
        class={`flex items-center justify-between py-1.5 pr-2 border-l-2 transition-colors ${
          isActive
            ? "border-[#D9261C] bg-[#D9261C]/10 text-[#F4F3EF]"
            : "border-transparent text-[#8A8985] hover:text-[#F4F3EF]"
        }`}
        style={{ paddingLeft: `${8 + depth * 14}px` }}
      >
        <div class="flex items-center gap-1.5 min-w-0">
          {hasChildren ? (
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              aria-label={`Toggle ${node.name}`}
              class="font-mono text-[10px] text-[#8A8985] hover:text-[#F4F3EF] w-4 text-center cursor-pointer"
            >
              {expanded ? "▾" : "▸"}
            </button>
          ) : (
            <span class="font-mono text-[10px] text-[#2B2B2B] w-4 text-center">└</span>
          )}

          {onSelectCategory ? (
            <button
              type="button"
              onClick={() => onSelectCategory(node.name)}
              class="text-xs font-medium truncate text-left cursor-pointer"
            >
              {node.name}
            </button>
          ) : (
            <a href={`/blog?category=${encodeURIComponent(node.name)}`} class="text-xs font-medium truncate">
              {node.name}
            </a>
          )}
        </div>

        <span class="font-mono text-[10px] text-[#8A8985] tabular-nums">
          {node.post_count ?? 0}
        </span>
      </div>

      {hasChildren && expanded && (
        <div>
          {node.children.map((child) => (
            <CategoryTreeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              activeCategory={activeCategory}
              onSelectCategory={onSelectCategory}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function BlogSidebar({
  categories,
  activeCategory,
  onSelectCategory,
  trendingPosts,
}: BlogSidebarProps) {
  return (
    <aside class="space-y-6">
      {/* Categories Tree */}
      <div class="border border-[#2B2B2B] bg-[#171717] p-5">
        <div class="flex items-center justify-between pb-3 mb-3 border-b border-[#2B2B2B]">
          <h3 class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] font-semibold">
            CATEGORIES TREE
          </h3>
          {activeCategory !== "All" && onSelectCategory && (
            <button
              type="button"
              onClick={() => onSelectCategory("All")}
              class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#D9261C] hover:underline cursor-pointer"
            >
              RESET
            </button>
          )}
        </div>

        <div class="space-y-0.5">
          {categories.map((node) => (
            <CategoryTreeItem
              key={node.id}
              node={node}
              activeCategory={activeCategory}
              onSelectCategory={onSelectCategory}
            />
          ))}
        </div>
      </div>

      {/* Trending Vertical News Stack */}
      <div class="border border-[#2B2B2B] bg-[#171717] p-5">
        <div class="flex items-center gap-2 pb-3 mb-4 border-b border-[#2B2B2B]">
          <span class="w-1.5 h-1.5 bg-[#D9261C]" />
          <h3 class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] font-semibold">
            TRENDING NOW
          </h3>
        </div>
        <div class="space-y-3">
          {trendingPosts.slice(0, 4).map((post) => (
            <PostCard key={post.slug} post={post} variant="compact" />
          ))}
        </div>
      </div>

      {/* Follow Us */}
      <div class="border border-[#2B2B2B] bg-[#171717] p-5">
        <h3 class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] font-semibold pb-3 mb-3 border-b border-[#2B2B2B]">
          FOLLOW KINBO
        </h3>
        <div class="grid grid-cols-1 gap-2">
          <a
            href="https://github.com/kinbotech"
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center justify-between px-3 py-2.5 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] text-xs font-mono uppercase tracking-[1.2px] text-[#F4F3EF] transition-colors"
          >
            <span>GITHUB</span>
            <span class="text-[#8A8985]">→</span>
          </a>
          <a
            href="https://x.com/kinbotech"
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center justify-between px-3 py-2.5 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] text-xs font-mono uppercase tracking-[1.2px] text-[#F4F3EF] transition-colors"
          >
            <span>X / TWITTER</span>
            <span class="text-[#8A8985]">→</span>
          </a>
          <a
            href="https://linkedin.com/company/kinbo-technologies"
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center justify-between px-3 py-2.5 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] text-xs font-mono uppercase tracking-[1.2px] text-[#F4F3EF] transition-colors"
          >
            <span>LINKEDIN</span>
            <span class="text-[#8A8985]">→</span>
          </a>
          <a
            href="/blog/feed.xml"
            class="flex items-center justify-between px-3 py-2.5 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] text-xs font-mono uppercase tracking-[1.2px] text-[#D9261C] transition-colors"
          >
            <span>RSS FEED</span>
            <span>XML</span>
          </a>
        </div>
      </div>
    </aside>
  );
}

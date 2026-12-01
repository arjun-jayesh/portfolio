import type { CategoryNode } from "../../lib/blog/types";

interface CategoryBarProps {
  categories: CategoryNode[];
  activeCategory: string;
  totalCount: number;
  searchQuery: string;
  onSelectCategory: (cat: string) => void;
  onSearchChange: (q: string) => void;
}

export default function CategoryBar({
  categories,
  activeCategory,
  totalCount,
  searchQuery,
  onSelectCategory,
  onSearchChange,
}: CategoryBarProps) {
  return (
    <div class="w-full border-y border-[#2B2B2B] bg-[#171717] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      {/* Horizontal Category Pills */}
      <div class="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
        <button
          type="button"
          onClick={() => onSelectCategory("All")}
          class={`shrink-0 px-3.5 py-2 border font-mono text-[11px] uppercase tracking-[1.2px] transition-colors cursor-pointer tabular-nums ${
            activeCategory === "All"
              ? "bg-[#D9261C] border-[#D9261C] text-[#F4F3EF] font-semibold"
              : "bg-[#111111] border-[#2B2B2B] text-[#8A8985] hover:text-[#F4F3EF] hover:border-[#F4F3EF]/40"
          }`}
        >
          ALL ({totalCount})
        </button>

        {categories.map((cat) => {
          const isActive = activeCategory.toLowerCase() === cat.name.toLowerCase();
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.name)}
              class={`shrink-0 px-3.5 py-2 border font-mono text-[11px] uppercase tracking-[1.2px] transition-colors cursor-pointer tabular-nums ${
                isActive
                  ? "bg-[#D9261C] border-[#D9261C] text-[#F4F3EF] font-semibold"
                  : "bg-[#111111] border-[#2B2B2B] text-[#8A8985] hover:text-[#F4F3EF] hover:border-[#F4F3EF]/40"
              }`}
            >
              {cat.name} ({cat.post_count ?? 0})
            </button>
          );
        })}
      </div>

      {/* Search Input */}
      <div class="relative w-full lg:w-72 shrink-0">
        <input
          type="search"
          value={searchQuery}
          onInput={(e) => onSearchChange((e.target as HTMLInputElement).value)}
          placeholder="SEARCH ARTICLES, TAGS..."
          aria-label="Search blog articles"
          class="w-full bg-[#111111] border border-[#2B2B2B] focus:border-[#D9261C] focus:outline-none px-3.5 py-2 pr-9 font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] placeholder:text-[#8A8985]"
        />
        <svg
          class="w-4 h-4 text-[#8A8985] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
          fill="none"
          stroke="currentColor"
          stroke-width="1.75"
          viewBox="0 0 24 24"
        >
          <circle cx="11" cy="11" r="7" />
          <path stroke-linecap="square" d="M20 20l-3.5-3.5" />
        </svg>
      </div>
    </div>
  );
}

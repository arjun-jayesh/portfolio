import { useMemo, useState } from "preact/hooks";
import type { BlogPost, CategoryNode } from "../../lib/blog/types";
import FeaturedHeroCarousel from "./FeaturedHeroCarousel";
import TrendingStrip from "./TrendingStrip";
import CategoryBar from "./CategoryBar";
import PostCard from "./PostCard";
import HorizontalBlogStack from "./HorizontalBlogStack";
import BlogSidebar from "./BlogSidebar";
import NewsletterCTA from "./NewsletterCTA";
import RecommendedGrid from "./RecommendedGrid";

interface BlogListingAppProps {
  initialPosts: BlogPost[];
  categories: CategoryNode[];
  initialCategory?: string;
}

const PAGE_SIZE = 7;

export default function BlogListingApp({
  initialPosts,
  categories,
  initialCategory = "All",
}: BlogListingAppProps) {
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialPosts.filter((post) => {
      const catMatch =
        activeCategory === "All" ||
        post.category.toLowerCase() === activeCategory.toLowerCase() ||
        (post.subcategory && post.subcategory.toLowerCase() === activeCategory.toLowerCase());

      if (!catMatch) return false;
      if (!q) return true;

      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [initialPosts, activeCategory, searchQuery]);

  const trendingPosts = useMemo(() => {
    return [...initialPosts].sort(
      (a, b) => (b.views || 0) - (a.views || 0) || new Date(b.rawDate).getTime() - new Date(a.rawDate).getTime()
    );
  }, [initialPosts]);

  const visiblePosts = filteredPosts.slice(0, visibleCount);
  const leadPost = visiblePosts[0];
  const upperGridPosts = visiblePosts.slice(1, 3);
  const lowerGridPosts = visiblePosts.slice(3);
  const horizontalStackPosts = initialPosts.slice(0, 6);
  const recommendedPosts = trendingPosts.slice(0, 4);

  function handleSelectCategory(cat: string) {
    setActiveCategory(cat);
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <div class="space-y-10">
      {/* ZONE 1: Featured Hero Carousel */}
      <FeaturedHeroCarousel posts={initialPosts} />

      {/* ZONE 2: Trending Posts Strip */}
      <TrendingStrip posts={initialPosts} />

      {/* ZONE 3: Category Breadcrumb & Search Bar */}
      <CategoryBar
        categories={categories}
        activeCategory={activeCategory}
        totalCount={initialPosts.length}
        searchQuery={searchQuery}
        onSelectCategory={handleSelectCategory}
        onSearchChange={(q) => {
          setSearchQuery(q);
          setVisibleCount(PAGE_SIZE);
        }}
      />

      {/* Active Breadcrumb Indicator */}
      {(activeCategory !== "All" || searchQuery.trim()) && (
        <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#171717] border border-[#2B2B2B] font-mono text-[11px] uppercase tracking-[1.2px]">
          <div class="flex items-center gap-2 text-[#8A8985]">
            <span>JOURNAL</span>
            <span>/</span>
            <span class="text-[#D9261C]">{activeCategory}</span>
            {searchQuery.trim() && (
              <>
                <span>/</span>
                <span class="text-[#F4F3EF]">"{searchQuery.trim()}"</span>
              </>
            )}
            <span class="ml-2 text-[#F4F3EF] tabular-nums">({filteredPosts.length} RESULTS)</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveCategory("All");
              setSearchQuery("");
            }}
            class="text-[#D9261C] hover:underline cursor-pointer"
          >
            CLEAR FILTERS ×
          </button>
        </div>
      )}

      {/* ZONE 4: Main Content Grid (8 cols) + Sidebar (4 cols) */}
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div class="lg:col-span-8 space-y-6">
          {filteredPosts.length === 0 ? (
            <div class="border border-[#2B2B2B] bg-[#171717] p-12 text-center space-y-4">
              <div class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#D9261C]">
                NO RESULTS
              </div>
              <h3 class="text-xl font-bold text-[#F4F3EF]">
                Nothing matched your search.
              </h3>
              <p class="text-sm text-[#8A8985] max-w-md mx-auto">
                Try clearing your filters or searching for another topic.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory("All");
                  setSearchQuery("");
                }}
                class="px-5 py-2.5 bg-[#D9261C] hover:bg-[#B81D14] text-[#F4F3EF] font-mono text-[11px] uppercase tracking-[1.2px] font-semibold transition-colors cursor-pointer"
              >
                VIEW ALL ARTICLES
              </button>
            </div>
          ) : (
            <>
              {leadPost && <PostCard post={leadPost} variant="large" />}

              {upperGridPosts.length > 0 && (
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {upperGridPosts.map((post) => (
                    <PostCard key={post.slug} post={post} variant="medium" />
                  ))}
                </div>
              )}

              {/* In-Between Horizontal Blog Stack */}
              {horizontalStackPosts.length > 1 && (
                <HorizontalBlogStack
                  posts={horizontalStackPosts}
                  title={activeCategory === "All" ? "MORE FROM THE ARCHIVE" : `MORE IN ${activeCategory.toUpperCase()}`}
                />
              )}

              {lowerGridPosts.length > 0 && (
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {lowerGridPosts.map((post) => (
                    <PostCard key={post.slug} post={post} variant="medium" />
                  ))}
                </div>
              )}

              {/* ZONE 7: Pagination / Load More */}
              {visibleCount < filteredPosts.length && (
                <div class="pt-4 flex items-center justify-between border-t border-[#2B2B2B]">
                  <span class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#8A8985] tabular-nums">
                    SHOWING {visiblePosts.length} OF {filteredPosts.length} ARTICLES
                  </span>
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 6)}
                    class="px-5 py-3 bg-[#171717] border border-[#2B2B2B] hover:border-[#D9261C] text-[#F4F3EF] font-mono text-[11px] uppercase tracking-[1.2px] transition-colors cursor-pointer"
                  >
                    LOAD MORE ARTICLES +
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        <div class="lg:col-span-4 lg:sticky lg:top-24">
          <BlogSidebar
            categories={categories}
            activeCategory={activeCategory}
            onSelectCategory={handleSelectCategory}
            trendingPosts={trendingPosts}
          />
        </div>
      </div>

      {/* ZONE 5: Newsletter CTA Band */}
      <NewsletterCTA />

      {/* ZONE 6: Recommended Grid */}
      <RecommendedGrid posts={recommendedPosts} title="RECOMMENDED" />
    </div>
  );
}

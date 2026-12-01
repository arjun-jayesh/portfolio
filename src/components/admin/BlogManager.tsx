import { useEffect, useMemo, useState } from "preact/hooks";
import type { BlogPost, Category, CategoryNode } from "../../lib/blog/types";
import BlogEditor from "./BlogEditor";
import CategoryManager from "./CategoryManager";
import CommentsModerator from "./CommentsModerator";
import BlogAnalytics from "./BlogAnalytics";
import IndexingManager from "./IndexingManager";
import { evaluatePostSeo } from "./SeoInspector";

interface BlogManagerProps {
  onPostChange?: () => void;
}

export default function BlogManager({ onPostChange }: BlogManagerProps) {
  const [subTab, setSubTab] = useState<"posts" | "categories" | "comments" | "analytics" | "indexing">("posts");
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [flatCats, setFlatCats] = useState<Category[]>([]);
  const [treeCats, setTreeCats] = useState<CategoryNode[]>([]);
  const [editingPost, setEditingPost] = useState<Partial<BlogPost> | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft" | "archived">("all");
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    setLoading(true);
    try {
      const [postsRes, catsRes] = await Promise.all([
        fetch("/api/blog?paginated=1&limit=100"),
        fetch("/api/blog/categories"),
      ]);
      const postsData = await postsRes.json();
      const catsData = await catsRes.json();
      setPosts(Array.isArray(postsData) ? postsData : postsData.posts || []);
      setFlatCats(catsData.flat || []);
      setTreeCats(catsData.tree || []);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [posts, search, statusFilter]);

  async function deletePost(slug: string) {
    if (!confirm(`Delete post "${slug}"?`)) return;
    await fetch(`/api/blog?slug=${encodeURIComponent(slug)}`, { method: "DELETE" });
    setSelectedSlugs((prev) => prev.filter((s) => s !== slug));
    await loadAll();
    onPostChange?.();
  }

  async function bulkUpdateStatus(nextStatus: "published" | "draft") {
    for (const slug of selectedSlugs) {
      const target = posts.find((p) => p.slug === slug);
      if (!target) continue;
      await fetch("/api/blog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...target, date: target.rawDate, status: nextStatus }),
      });
    }
    setSelectedSlugs([]);
    await loadAll();
    onPostChange?.();
  }

  if (editingPost) {
    return (
      <BlogEditor
        post={editingPost}
        categories={flatCats}
        allPosts={posts}
        onSaved={() => {
          setEditingPost(null);
          loadAll();
          onPostChange?.();
        }}
        onCancel={() => setEditingPost(null)}
      />
    );
  }

  return (
    <div class="space-y-6">
      {/* Sub-navigation */}
      <div class="flex flex-wrap items-center justify-between gap-4 border-b border-[#2B2B2B] pb-4">
        <div class="flex flex-wrap items-center gap-2">
          {[
            { id: "posts", label: `CMS POSTS (${posts.length})` },
            { id: "categories", label: `CATEGORIES (${flatCats.length})` },
            { id: "comments", label: "COMMENTS" },
            { id: "analytics", label: "LIVE ANALYTICS & SEO" },
            { id: "indexing", label: "INDEXING & SITEMAPS" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              class={`px-3.5 py-2 border font-mono text-[11px] uppercase tracking-[1.2px] cursor-pointer tabular-nums ${
                subTab === t.id
                  ? "bg-[#D9261C] border-[#D9261C] text-[#F4F3EF] font-semibold"
                  : "bg-[#171717] border-[#2B2B2B] text-[#8A8985] hover:text-[#F4F3EF]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {subTab === "posts" && (
          <button
            type="button"
            onClick={() =>
              setEditingPost({
                slug: "",
                title: "",
                category: flatCats[0]?.name || "Software",
                status: "published",
                tags: [],
                body: "",
                excerpt: "",
              })
            }
            class="px-4 py-2 bg-[#D9261C] hover:bg-[#B81D14] font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] font-semibold cursor-pointer"
          >
            + NEW ARTICLE
          </button>
        )}
      </div>

      {subTab === "posts" && (
        <div class="space-y-4">
          {/* Search, Status Filter & Bulk Actions */}
          <div class="flex flex-wrap items-center justify-between gap-3 border border-[#2B2B2B] bg-[#171717] p-3">
            <div class="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={search}
                onInput={(e) => setSearch((e.target as HTMLInputElement).value)}
                placeholder="SEARCH POSTS..."
                class="bg-[#111111] border border-[#2B2B2B] px-3 py-1.5 font-mono text-xs text-[#F4F3EF] w-56"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter((e.target as HTMLSelectElement).value as typeof statusFilter)}
                class="bg-[#111111] border border-[#2B2B2B] px-3 py-1.5 font-mono text-xs text-[#F4F3EF]"
              >
                <option value="all">ALL STATUS</option>
                <option value="published">PUBLISHED</option>
                <option value="draft">DRAFT</option>
                <option value="archived">ARCHIVED</option>
              </select>
            </div>

            {selectedSlugs.length > 0 && (
              <div class="flex items-center gap-2 font-mono text-[10px] uppercase">
                <span class="text-[#8A8985]">{selectedSlugs.length} SELECTED:</span>
                <button
                  type="button"
                  onClick={() => bulkUpdateStatus("published")}
                  class="px-2.5 py-1 bg-[#111111] border border-[#2B2B2B] hover:border-[#F4F3EF] text-[#F4F3EF] cursor-pointer"
                >
                  PUBLISH
                </button>
                <button
                  type="button"
                  onClick={() => bulkUpdateStatus("draft")}
                  class="px-2.5 py-1 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] text-[#8A8985] cursor-pointer"
                >
                  SET DRAFT
                </button>
              </div>
            )}
          </div>

          <div class="border border-[#2B2B2B] bg-[#171717] divide-y divide-[#2B2B2B]">
            {loading ? (
              <div class="p-6 font-mono text-xs text-[#8A8985]">LOADING POSTS...</div>
            ) : filteredPosts.length === 0 ? (
              <div class="p-8 text-center font-mono text-xs text-[#8A8985]">
                NO POSTS MATCH YOUR FILTER.
              </div>
            ) : (
              filteredPosts.map((p) => {
                const seo = evaluatePostSeo({
                  title: p.title,
                  slug: p.slug,
                  excerpt: p.excerpt,
                  body: p.body,
                  category: p.category,
                  coverImage: p.cover_image || undefined,
                  metaTitle: p.meta_title || undefined,
                  metaDescription: p.meta_description || undefined,
                  ogImage: p.og_image || undefined,
                  tags: p.tags,
                });
                const checked = selectedSlugs.includes(p.slug);
                return (
                  <div
                    key={p.slug}
                    class="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#111111]/60 transition-colors"
                  >
                    <div class="flex items-start gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedSlugs(
                            checked
                              ? selectedSlugs.filter((s) => s !== p.slug)
                              : [...selectedSlugs, p.slug]
                          )
                        }
                        class="mt-1 accent-[#D9261C] cursor-pointer"
                      />
                      <div class="space-y-1 min-w-0">
                        <div class="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[1.2px]">
                          <span
                            class={`px-1.5 py-0.5 ${
                              p.status === "published"
                                ? "bg-[#D9261C] text-[#F4F3EF]"
                                : "border border-[#2B2B2B] text-[#8A8985]"
                            }`}
                          >
                            {p.status}
                          </span>
                          {p.featured && (
                            <span class="px-1.5 py-0.5 border border-[#D9261C] text-[#D9261C]">
                              FEATURED
                            </span>
                          )}
                          <span class="text-[#8A8985]">{p.category}</span>
                          <span class="text-[#8A8985] tabular-nums">· {p.views} VIEWS</span>
                          <span
                            class={`tabular-nums ${
                              seo.score >= 80 ? "text-[#F4F3EF]" : "text-[#D9261C]"
                            }`}
                          >
                            · SEO {seo.score}/100
                          </span>
                        </div>
                        <h4 class="text-sm font-bold text-[#F4F3EF] truncate">{p.title}</h4>
                        <div class="font-mono text-[10px] text-[#8A8985] truncate">/blog/{p.slug}</div>
                      </div>
                    </div>

                    <div class="flex items-center gap-2 shrink-0 font-mono text-[10px] uppercase">
                      <a
                        href={`/blog/${p.slug}`}
                        target="_blank"
                        class="px-2.5 py-1.5 bg-[#111111] border border-[#2B2B2B] hover:border-[#F4F3EF] text-[#8A8985] hover:text-[#F4F3EF]"
                      >
                        VIEW
                      </a>
                      <button
                        type="button"
                        onClick={() => setEditingPost(p)}
                        class="px-2.5 py-1.5 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] text-[#F4F3EF] cursor-pointer"
                      >
                        EDIT
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePost(p.slug)}
                        class="px-2.5 py-1.5 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] text-[#D9261C] cursor-pointer"
                      >
                        DELETE
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {subTab === "categories" && (
        <CategoryManager flat={flatCats} tree={treeCats} onRefresh={loadAll} />
      )}

      {subTab === "comments" && <CommentsModerator />}

      {subTab === "analytics" && (
        <BlogAnalytics
          posts={posts}
          onEditPost={(p) => setEditingPost(p)}
          onRefreshPosts={loadAll}
        />
      )}

      {subTab === "indexing" && <IndexingManager posts={posts} />}
    </div>
  );
}

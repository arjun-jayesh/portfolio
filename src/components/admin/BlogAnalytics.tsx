import { useEffect, useMemo, useState } from "preact/hooks";
import type { BlogComment, BlogPost } from "../../lib/blog/types";
import { evaluatePostSeo } from "./SeoInspector";

interface BlogAnalyticsProps {
  posts: BlogPost[];
  onEditPost?: (post: BlogPost) => void;
  onRefreshPosts?: () => Promise<void> | void;
}

export default function BlogAnalytics({
  posts,
  onEditPost,
  onRefreshPosts,
}: BlogAnalyticsProps) {
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState<string>(new Date().toLocaleTimeString());
  const [comments, setComments] = useState<BlogComment[]>([]);

  async function syncLiveMetrics() {
    setRefreshing(true);
    try {
      const [cRes] = await Promise.all([
        fetch("/api/blog/comments?admin=1&status=all"),
        onRefreshPosts ? Promise.resolve(onRefreshPosts()) : Promise.resolve(),
      ]);
      const cData = await cRes.json();
      setComments(cData.comments || []);
      setLastSynced(new Date().toLocaleTimeString());
    } catch {
      // Keep last known snapshot
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    syncLiveMetrics();
  }, []);

  useEffect(() => {
    if (!liveEnabled) return;
    const id = setInterval(syncLiveMetrics, 15000);
    return () => clearInterval(id);
  }, [liveEnabled]);

  const stats = useMemo(() => {
    const totalPosts = posts.length;
    const published = posts.filter((p) => p.status === "published").length;
    const drafts = posts.filter((p) => p.status === "draft").length;
    const totalViews = posts.reduce((acc, p) => acc + (p.views || 0), 0);
    const totalLikes = posts.reduce((acc, p) => acc + (p.likes || 0), 0);
    const approvedComments = comments.filter((c) => c.status === "approved").length;
    const pendingComments = comments.filter((c) => c.status === "pending").length;
    const engagementRate =
      totalViews > 0 ? (((totalLikes + approvedComments) / totalViews) * 100).toFixed(1) : "0.0";

    const seoAudits = posts.map((p) => ({
      post: p,
      audit: evaluatePostSeo({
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
      }),
    }));

    const avgSeo =
      seoAudits.length > 0
        ? Math.round(seoAudits.reduce((s, a) => s + a.audit.score, 0) / seoAudits.length)
        : 0;

    return {
      totalPosts,
      published,
      drafts,
      totalViews,
      totalLikes,
      approvedComments,
      pendingComments,
      engagementRate,
      seoAudits,
      avgSeo,
    };
  }, [posts, comments]);

  const topPosts = [...posts].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);
  const maxViews = Math.max(1, topPosts[0]?.views || 1);

  const catMap = new Map<string, number>();
  for (const p of posts) catMap.set(p.category, (catMap.get(p.category) || 0) + 1);
  const catList = Array.from(catMap.entries()).sort((a, b) => b[1] - a[1]);

  return (
    <div class="space-y-6">
      {/* Live Telemetry Bar */}
      <div class="flex flex-wrap items-center justify-between gap-4 border border-[#2B2B2B] bg-[#171717] px-5 py-3">
        <div class="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[1.2px]">
          <span class={`w-2 h-2 ${liveEnabled ? "bg-[#D9261C] animate-pulse" : "bg-[#8A8985]"}`} />
          <span class="text-[#F4F3EF]">
            {liveEnabled ? "LIVE TELEMETRY (15S POLL)" : "TELEMETRY PAUSED"}
          </span>
          <span class="text-[#8A8985] tabular-nums">LAST SYNC: {lastSynced}</span>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLiveEnabled(!liveEnabled)}
            class="px-3 py-1.5 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[10px] uppercase text-[#F4F3EF] cursor-pointer"
          >
            {liveEnabled ? "PAUSE" : "RESUME LIVE"}
          </button>
          <button
            type="button"
            disabled={refreshing}
            onClick={syncLiveMetrics}
            class="px-3 py-1.5 bg-[#D9261C] hover:bg-[#B81D14] font-mono text-[10px] uppercase text-[#F4F3EF] cursor-pointer disabled:opacity-50"
          >
            {refreshing ? "SYNCING..." : "REFRESH NOW"}
          </button>
        </div>
      </div>

      {/* 6-KPI Grid */}
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: "PUBLISHED / TOTAL", value: `${stats.published}/${stats.totalPosts}` },
          { label: "TOTAL VIEWS", value: stats.totalViews.toLocaleString() },
          { label: "TOTAL LIKES", value: stats.totalLikes.toLocaleString() },
          { label: "ENGAGEMENT", value: `${stats.engagementRate}%` },
          { label: "COMMENTS (PEND)", value: `${stats.approvedComments} (${stats.pendingComments})` },
          { label: "AVG SEO SCORE", value: `${stats.avgSeo}/100` },
        ].map((kpi) => (
          <div key={kpi.label} class="border border-[#2B2B2B] bg-[#171717] p-4">
            <div class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] mb-1">
              {kpi.label}
            </div>
            <div class="text-xl sm:text-2xl font-bold text-[#F4F3EF] tabular-nums">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="border border-[#2B2B2B] bg-[#171717] p-5 space-y-4">
          <div class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#D9261C] font-semibold pb-3 border-b border-[#2B2B2B]">
            TOP 5 ARTICLES BY VIEWS
          </div>
          <div class="space-y-3">
            {topPosts.map((p) => {
              const pct = Math.max(4, Math.round(((p.views || 0) / maxViews) * 100));
              return (
                <div key={p.slug} class="space-y-1">
                  <div class="flex items-center justify-between text-xs">
                    <span class="text-[#F4F3EF] truncate pr-3">{p.title}</span>
                    <span class="font-mono text-[11px] text-[#8A8985] tabular-nums shrink-0">
                      {p.views} VIEWS · {p.likes} LIKES
                    </span>
                  </div>
                  <div class="w-full h-2.5 bg-[#242424]">
                    <div class="h-full bg-[#D9261C]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div class="border border-[#2B2B2B] bg-[#171717] p-5 space-y-4">
          <div class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] font-semibold pb-3 border-b border-[#2B2B2B]">
            CATEGORY DISTRIBUTION
          </div>
          <div class="space-y-3">
            {catList.map(([cat, count], idx) => {
              const pct = Math.round((count / Math.max(1, stats.totalPosts)) * 100);
              const barColor = idx === 0 ? "bg-[#D9261C]" : idx === 1 ? "bg-[#F4F3EF]" : "bg-[#3A3A3A]";
              return (
                <div key={cat} class="space-y-1">
                  <div class="flex items-center justify-between font-mono text-[11px] uppercase tabular-nums">
                    <span class="text-[#F4F3EF]">{cat}</span>
                    <span class="text-[#8A8985]">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div class="w-full h-2.5 bg-[#242424]">
                    <div class={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Site-Wide SEO Health Matrix */}
      <div class="border border-[#2B2B2B] bg-[#171717]">
        <div class="px-5 py-3.5 border-b border-[#2B2B2B] flex items-center justify-between">
          <span class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] font-semibold">
            CONTENT SEO HEALTH MATRIX
          </span>
          <span class="font-mono text-[10px] text-[#8A8985] tabular-nums">
            {stats.seoAudits.length} ARTICLES AUDITED
          </span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-[#2B2B2B] bg-[#111111] font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985]">
                <th class="py-2.5 px-4">ARTICLE</th>
                <th class="py-2.5 px-4">STATUS</th>
                <th class="py-2.5 px-4">WORDS</th>
                <th class="py-2.5 px-4">VIEWS</th>
                <th class="py-2.5 px-4">SEO SCORE</th>
                <th class="py-2.5 px-4 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#2B2B2B] text-xs">
              {stats.seoAudits.map(({ post, audit }) => (
                <tr key={post.slug} class="hover:bg-[#111111]/60">
                  <td class="py-3 px-4 font-bold text-[#F4F3EF] max-w-xs truncate">{post.title}</td>
                  <td class="py-3 px-4 font-mono text-[10px] uppercase text-[#8A8985]">{post.status}</td>
                  <td class="py-3 px-4 font-mono text-[11px] text-[#8A8985] tabular-nums">{audit.wordCount}</td>
                  <td class="py-3 px-4 font-mono text-[11px] text-[#8A8985] tabular-nums">{post.views}</td>
                  <td class="py-3 px-4 font-mono text-[11px] tabular-nums">
                    <span class={audit.score >= 80 ? "text-[#F4F3EF]" : "text-[#D9261C] font-bold"}>
                      {audit.score}/100
                    </span>
                  </td>
                  <td class="py-3 px-4 text-right">
                    {onEditPost && (
                      <button
                        type="button"
                        onClick={() => onEditPost(post)}
                        class="px-2.5 py-1 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[10px] uppercase text-[#F4F3EF] cursor-pointer"
                      >
                        OPTIMIZE
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import { useState } from "preact/hooks";
import type { BlogPost } from "../../lib/blog/types";

interface IndexingManagerProps {
  posts: BlogPost[];
}

export default function IndexingManager({ posts }: IndexingManagerProps) {
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState("");
  const [previewUrl, setPreviewUrl] = useState("/sitemap-index.xml");
  const [previewBody, setPreviewBody] = useState("");
  const [loadingPreview, setLoadingPreview] = useState(false);

  const publishedPosts = posts.filter((p) => p.status === "published");

  async function submitIndexNow(urls: string[]) {
    setSubmitting(true);
    setResult("");
    try {
      const res = await fetch("/api/blog/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "IndexNow failed");
      setResult(`Submitted ${data.submitted} URL(s) to IndexNow (HTTP ${data.status}).`);
    } catch (e: unknown) {
      setResult(e instanceof Error ? e.message : "IndexNow submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function inspectEndpoint(path: string) {
    setPreviewUrl(path);
    setLoadingPreview(true);
    try {
      const res = await fetch(path);
      const text = await res.text();
      setPreviewBody(text.slice(0, 4000));
    } catch {
      setPreviewBody("Unable to load endpoint preview.");
    } finally {
      setLoadingPreview(false);
    }
  }

  return (
    <div class="space-y-6">
      {/* Discovery Endpoints & IndexNow */}
      <div class="border border-[#2B2B2B] bg-[#171717] p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#2B2B2B]">
          <div>
            <div class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#D9261C] font-semibold">
              CRAWLER DISCOVERY & INDEXNOW
            </div>
            <p class="text-xs text-[#8A8985] mt-1">
              Inspect sitemaps, robots.txt, and llms.txt or notify search engines when new stories go live.
            </p>
          </div>

          <button
            type="button"
            disabled={submitting || publishedPosts.length === 0}
            onClick={() =>
              submitIndexNow(publishedPosts.map((p) => `https://kinbosoft.com/blog/${p.slug}`))
            }
            class="px-4 py-2 bg-[#D9261C] hover:bg-[#B81D14] disabled:opacity-50 font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] font-semibold cursor-pointer"
          >
            {submitting ? "SUBMITTING..." : `PING INDEXNOW (${publishedPosts.length} URLS)`}
          </button>
        </div>

        {result && (
          <div class="p-3 bg-[#111111] border border-[#2B2B2B] font-mono text-xs text-[#F4F3EF]">
            {result}
          </div>
        )}

        <div class="flex flex-wrap gap-2">
          {["/sitemap.xml", "/robots.txt", "/llms.txt", "/blog/feed.xml"].map((ep) => (
            <button
              key={ep}
              type="button"
              onClick={() => inspectEndpoint(ep)}
              class={`px-3 py-1.5 border font-mono text-[11px] cursor-pointer ${
                previewUrl === ep
                  ? "bg-[#D9261C] border-[#D9261C] text-[#F4F3EF]"
                  : "bg-[#111111] border-[#2B2B2B] text-[#8A8985] hover:text-[#F4F3EF]"
              }`}
            >
              {ep}
            </button>
          ))}
        </div>

        {previewBody && (
          <pre class="p-4 bg-[#111111] border border-[#2B2B2B] text-[11px] font-mono text-[#F4F3EF]/85 overflow-x-auto max-h-64">
            {loadingPreview ? "Loading..." : previewBody}
          </pre>
        )}
      </div>

      {/* Published URLs Table */}
      <div class="border border-[#2B2B2B] bg-[#171717]">
        <div class="px-5 py-3.5 border-b border-[#2B2B2B] font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] font-semibold">
          PUBLISHED BLOG URLS ({publishedPosts.length})
        </div>
        <div class="divide-y divide-[#2B2B2B]">
          {publishedPosts.map((p) => (
            <div key={p.slug} class="px-5 py-3 flex items-center justify-between gap-4">
              <div class="min-w-0">
                <div class="text-xs font-bold text-[#F4F3EF] truncate">{p.title}</div>
                <div class="font-mono text-[10px] text-[#8A8985] truncate">
                  https://kinbosoft.com/blog/{p.slug}
                </div>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitIndexNow([`https://kinbosoft.com/blog/${p.slug}`])}
                class="px-3 py-1 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[10px] uppercase text-[#F4F3EF] cursor-pointer shrink-0"
              >
                SUBMIT URL
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

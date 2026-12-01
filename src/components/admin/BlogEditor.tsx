import { useMemo, useRef, useState } from "preact/hooks";
import { marked } from "marked";
import type { BlogPost, Category, PostStatus } from "../../lib/blog/types";
import { calculateReadTime, extractTableOfContents } from "../../lib/blog/markdown";
import SeoInspector, { evaluatePostSeo } from "./SeoInspector";

interface BlogEditorProps {
  post: Partial<BlogPost>;
  categories: Category[];
  allPosts: BlogPost[];
  onSaved: () => void;
  onCancel: () => void;
}

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export default function BlogEditor({
  post,
  categories,
  allPosts,
  onSaved,
  onCancel,
}: BlogEditorProps) {
  const isEditing = Boolean(post.slug);
  const [title, setTitle] = useState(post.title || "");
  const [slug, setSlug] = useState(post.slug || "");
  const [slugLocked, setSlugLocked] = useState(isEditing);
  const [category, setCategory] = useState(post.category || categories[0]?.name || "Software");
  const [subcategory, setSubcategory] = useState(post.subcategory || "");
  const [tags, setTags] = useState<string[]>(post.tags || []);
  const [tagInput, setTagInput] = useState("");
  const [coverImage, setCoverImage] = useState(post.cover_image || "");
  const [excerpt, setExcerpt] = useState(post.excerpt || "");
  const [body, setBody] = useState(post.body || "");
  const [author, setAuthor] = useState(post.author || "Arjun Jayesh");
  const [featured, setFeatured] = useState(Boolean(post.featured));
  const [status, setStatus] = useState<PostStatus>(post.status || "published");
  const [date, setDate] = useState(
    post.rawDate ? post.rawDate.split("T")[0] : new Date().toISOString().split("T")[0]
  );
  const [metaTitle, setMetaTitle] = useState(post.meta_title || "");
  const [metaDescription, setMetaDescription] = useState(post.meta_description || "");
  const [ogImage, setOgImage] = useState(post.og_image || "");
  const [relatedSlugs, setRelatedSlugs] = useState<string[]>(post.related_slugs || []);

  const [viewMode, setViewMode] = useState<"write" | "split" | "seo">("split");
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [showLinkPicker, setShowLinkPicker] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const rootCategories = categories.filter((c) => !c.parent_id);
  const selectedParent = categories.find((c) => c.name.toLowerCase() === category.toLowerCase());
  const childCategories = selectedParent
    ? categories.filter((c) => c.parent_id === selectedParent.id)
    : [];

  const liveMetrics = useMemo(() => {
    const readTime = calculateReadTime(body);
    const toc = extractTableOfContents(body);
    const seo = evaluatePostSeo({
      title,
      slug,
      excerpt,
      body,
      category,
      coverImage,
      metaTitle,
      metaDescription,
      ogImage,
      tags,
    });
    const renderedHtml = marked.parse(body || "", { gfm: true, breaks: false }) as string;
    return { readTime, toc, seo, renderedHtml };
  }, [title, slug, excerpt, body, category, coverImage, metaTitle, metaDescription, ogImage, tags]);

  const mediaLibraryUrls = useMemo(() => {
    const urls = new Set<string>();
    for (const p of allPosts) {
      if (p.cover_image) urls.add(p.cover_image);
      const matches = (p.body || "").matchAll(/!\[[^\]]*\]\(([^)]+)\)/g);
      for (const m of matches) {
        if (m[1]) urls.add(m[1]);
      }
    }
    return Array.from(urls);
  }, [allPosts]);

  function handleTitleChange(val: string) {
    setTitle(val);
    if (!slugLocked) setSlug(toSlug(val));
  }

  function addTag() {
    const clean = tagInput.trim().toLowerCase();
    if (clean && !tags.includes(clean)) setTags([...tags, clean]);
    setTagInput("");
  }

  function insertMarkdown(before: string, after = "") {
    const el = textareaRef.current;
    if (!el) {
      setBody((prev) => `${prev}\n${before}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = body.slice(start, end) || "text";
    const next = body.slice(0, start) + before + selected + after + body.slice(end);
    setBody(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    }, 0);
  }

  async function handleImageUpload(file: File, target: "cover" | "inline") {
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/blog/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");

      if (target === "cover") setCoverImage(data.url);
      else insertMarkdown(`\n![Image caption](${data.url})\n`, "");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(targetStatus?: PostStatus) {
    if (!title.trim() || !slug.trim()) {
      setError("Title and slug are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/blog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: slug.trim(),
          title: title.trim(),
          category,
          subcategory: subcategory || null,
          tags,
          author,
          date,
          excerpt: excerpt.trim(),
          body,
          cover_image: coverImage.trim() || null,
          featured,
          status: targetStatus || status,
          meta_title: metaTitle.trim() || null,
          meta_description: metaDescription.trim() || null,
          og_image: ogImage.trim() || null,
          related_slugs: relatedSlugs,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save post");
      onSaved();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div class="border border-[#2B2B2B] bg-[#171717] p-6 space-y-6">
      {/* Top Action Header + Live Telemetry */}
      <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#2B2B2B]">
        <div class="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            class="px-3.5 py-2 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] cursor-pointer"
          >
            ← BACK
          </button>

          <div class="flex items-center gap-3 px-3 py-1.5 bg-[#111111] border border-[#2B2B2B] font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] tabular-nums">
            <span>{liveMetrics.seo.wordCount} WORDS</span>
            <span>·</span>
            <span>{liveMetrics.readTime} MIN READ</span>
            <span>·</span>
            <span class={liveMetrics.seo.score >= 80 ? "text-[#F4F3EF]" : "text-[#D9261C]"}>
              SEO {liveMetrics.seo.score}/100
            </span>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="flex border border-[#2B2B2B] bg-[#111111]">
            {(["write", "split", "seo"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                class={`px-3 py-2 font-mono text-[10px] uppercase tracking-[1.2px] cursor-pointer ${
                  viewMode === mode
                    ? "bg-[#D9261C] text-[#F4F3EF] font-semibold"
                    : "text-[#8A8985] hover:text-[#F4F3EF]"
                }`}
              >
                {mode === "seo" ? "SEO & SERP" : mode}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave("draft")}
            class="px-4 py-2 bg-[#111111] border border-[#2B2B2B] hover:border-[#F4F3EF] font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] cursor-pointer disabled:opacity-50"
          >
            SAVE DRAFT
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave("published")}
            class="px-5 py-2 bg-[#D9261C] hover:bg-[#B81D14] font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] font-semibold cursor-pointer disabled:opacity-50"
          >
            {saving ? "SAVING..." : "PUBLISH →"}
          </button>
        </div>
      </div>

      {error && (
        <div class="p-3 bg-[#D9261C]/15 border border-[#D9261C] font-mono text-xs text-[#F4F3EF]">
          {error}
        </div>
      )}

      {/* Title & Slug */}
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] mb-1.5">
            TITLE *
          </label>
          <input
            type="text"
            value={title}
            onInput={(e) => handleTitleChange((e.target as HTMLInputElement).value)}
            placeholder="Deterministic Schedulers at Scale"
            class="w-full bg-[#111111] border border-[#2B2B2B] focus:border-[#D9261C] focus:outline-none px-3.5 py-2.5 text-sm text-[#F4F3EF]"
          />
        </div>
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985]">
              SLUG *
            </label>
            <button
              type="button"
              onClick={() => setSlugLocked(!slugLocked)}
              class="font-mono text-[10px] uppercase text-[#D9261C] cursor-pointer"
            >
              {slugLocked ? "UNLOCK AUTO" : "AUTO-SYNC"}
            </button>
          </div>
          <input
            type="text"
            value={slug}
            onInput={(e) => {
              setSlugLocked(true);
              setSlug((e.target as HTMLInputElement).value);
            }}
            placeholder="deterministic-schedulers-at-scale"
            class="w-full bg-[#111111] border border-[#2B2B2B] focus:border-[#D9261C] focus:outline-none px-3.5 py-2.5 font-mono text-xs text-[#F4F3EF]"
          />
        </div>
      </div>

      {viewMode === "seo" ? (
        <div class="space-y-6">
          {/* SEO Overrides Form */}
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 border border-[#2B2B2B] bg-[#111111] p-4">
            <div>
              <label class="block font-mono text-[10px] uppercase text-[#8A8985] mb-1">
                META TITLE OVERRIDE
              </label>
              <input
                type="text"
                value={metaTitle}
                onInput={(e) => setMetaTitle((e.target as HTMLInputElement).value)}
                placeholder={title || "Defaults to article title"}
                class="w-full bg-[#171717] border border-[#2B2B2B] px-3 py-2 text-xs text-[#F4F3EF]"
              />
            </div>
            <div>
              <label class="block font-mono text-[10px] uppercase text-[#8A8985] mb-1">
                OG IMAGE OVERRIDE
              </label>
              <input
                type="url"
                value={ogImage}
                onInput={(e) => setOgImage((e.target as HTMLInputElement).value)}
                placeholder={coverImage || "Defaults to cover image"}
                class="w-full bg-[#171717] border border-[#2B2B2B] px-3 py-2 font-mono text-xs text-[#F4F3EF]"
              />
            </div>
            <div class="md:col-span-2">
              <label class="block font-mono text-[10px] uppercase text-[#8A8985] mb-1">
                META DESCRIPTION OVERRIDE
              </label>
              <textarea
                rows={2}
                value={metaDescription}
                onInput={(e) => setMetaDescription((e.target as HTMLTextAreaElement).value)}
                placeholder={excerpt || "Defaults to excerpt"}
                class="w-full bg-[#171717] border border-[#2B2B2B] p-3 text-xs text-[#F4F3EF]"
              />
            </div>
            <div class="md:col-span-2">
              <label class="block font-mono text-[10px] uppercase text-[#8A8985] mb-1.5">
                RELATED ARTICLES
              </label>
              <div class="flex flex-wrap gap-2">
                {allPosts
                  .filter((p) => p.slug !== slug)
                  .slice(0, 14)
                  .map((p) => {
                    const selected = relatedSlugs.includes(p.slug);
                    return (
                      <button
                        key={p.slug}
                        type="button"
                        onClick={() =>
                          setRelatedSlugs(
                            selected ? relatedSlugs.filter((s) => s !== p.slug) : [...relatedSlugs, p.slug]
                          )
                        }
                        class={`px-2.5 py-1 border font-mono text-[10px] cursor-pointer ${
                          selected
                            ? "bg-[#D9261C] border-[#D9261C] text-[#F4F3EF]"
                            : "bg-[#171717] border-[#2B2B2B] text-[#8A8985]"
                        }`}
                      >
                        {p.slug}
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>

          <SeoInspector
            title={title}
            slug={slug}
            excerpt={excerpt}
            body={body}
            category={category}
            coverImage={coverImage}
            metaTitle={metaTitle}
            metaDescription={metaDescription}
            ogImage={ogImage}
            tags={tags}
          />
        </div>
      ) : (
        <>
          {/* Category, Subcategory, Tags */}
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label class="block font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] mb-1.5">
                CATEGORY
              </label>
              <select
                value={category}
                onChange={(e) => {
                  setCategory((e.target as HTMLSelectElement).value);
                  setSubcategory("");
                }}
                class="w-full bg-[#111111] border border-[#2B2B2B] focus:border-[#D9261C] focus:outline-none px-3.5 py-2.5 font-mono text-xs text-[#F4F3EF]"
              >
                {(rootCategories.length > 0 ? rootCategories : categories).map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label class="block font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] mb-1.5">
                SUBCATEGORY
              </label>
              {childCategories.length > 0 ? (
                <select
                  value={subcategory}
                  onChange={(e) => setSubcategory((e.target as HTMLSelectElement).value)}
                  class="w-full bg-[#111111] border border-[#2B2B2B] focus:border-[#D9261C] focus:outline-none px-3.5 py-2.5 font-mono text-xs text-[#F4F3EF]"
                >
                  <option value="">None</option>
                  {childCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={subcategory}
                  onInput={(e) => setSubcategory((e.target as HTMLInputElement).value)}
                  placeholder="Optional subcategory"
                  class="w-full bg-[#111111] border border-[#2B2B2B] focus:border-[#D9261C] focus:outline-none px-3.5 py-2.5 font-mono text-xs text-[#F4F3EF]"
                />
              )}
            </div>

            <div>
              <label class="block font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] mb-1.5">
                TAGS
              </label>
              <div class="flex gap-1.5">
                <input
                  type="text"
                  value={tagInput}
                  onInput={(e) => setTagInput((e.target as HTMLInputElement).value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                  placeholder="Add tag + Enter"
                  class="flex-1 bg-[#111111] border border-[#2B2B2B] focus:border-[#D9261C] focus:outline-none px-3 py-2 font-mono text-xs text-[#F4F3EF]"
                />
                <button
                  type="button"
                  onClick={addTag}
                  class="px-3 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-xs text-[#F4F3EF] cursor-pointer"
                >
                  +
                </button>
              </div>
              {tags.length > 0 && (
                <div class="flex flex-wrap gap-1.5 mt-2">
                  {tags.map((t) => (
                    <span
                      key={t}
                      class="px-2 py-0.5 bg-[#111111] border border-[#2B2B2B] font-mono text-[10px] text-[#F4F3EF] inline-flex items-center gap-1.5"
                    >
                      #{t}
                      <button
                        type="button"
                        onClick={() => setTags(tags.filter((x) => x !== t))}
                        class="text-[#D9261C] cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Cover Image & Excerpt */}
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div class="lg:col-span-5 border border-[#2B2B2B] bg-[#111111] p-4 space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985]">
                  COVER IMAGE
                </span>
                <div class="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    class="hidden"
                    onChange={(e) => {
                      const f = (e.target as HTMLInputElement).files?.[0];
                      if (f) handleImageUpload(f, "cover");
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    class="px-2.5 py-1 bg-[#171717] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[10px] uppercase text-[#F4F3EF] cursor-pointer"
                  >
                    {uploading ? "UPLOADING..." : "UPLOAD"}
                  </button>
                  {coverImage && (
                    <button
                      type="button"
                      onClick={() => setCoverImage("")}
                      class="px-2.5 py-1 bg-[#171717] border border-[#2B2B2B] text-[#D9261C] font-mono text-[10px] uppercase cursor-pointer"
                    >
                      CLEAR
                    </button>
                  )}
                </div>
              </div>
              <input
                type="url"
                value={coverImage}
                onInput={(e) => setCoverImage((e.target as HTMLInputElement).value)}
                placeholder="https://res.cloudinary.com/..."
                class="w-full bg-[#171717] border border-[#2B2B2B] px-3 py-2 font-mono text-xs text-[#F4F3EF]"
              />
              {coverImage && (
                <img src={coverImage} alt="Cover" class="w-full h-24 object-cover border border-[#2B2B2B]" />
              )}
            </div>

            <div class="lg:col-span-7 border border-[#2B2B2B] bg-[#111111] p-4 space-y-2">
              <div class="flex items-center justify-between">
                <label class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985]">
                  EXCERPT (CARD & META DESCRIPTION)
                </label>
                <span class="font-mono text-[10px] text-[#8A8985] tabular-nums">
                  {excerpt.length}/160
                </span>
              </div>
              <textarea
                rows={4}
                value={excerpt}
                onInput={(e) => setExcerpt((e.target as HTMLTextAreaElement).value)}
                placeholder="Concise 1-2 sentence technical summary..."
                class="w-full bg-[#171717] border border-[#2B2B2B] focus:border-[#D9261C] focus:outline-none p-3 text-sm text-[#F4F3EF]"
              />
            </div>
          </div>

          {/* Markdown Toolbar & Split-Pane Editor */}
          <div class="border border-[#2B2B2B] bg-[#111111]">
            <div class="px-3 py-2 border-b border-[#2B2B2B] bg-[#171717] flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1">
                {[
                  { label: "B", before: "**", after: "**" },
                  { label: "I", before: "*", after: "*" },
                  { label: "H2", before: "\n## ", after: "\n" },
                  { label: "H3", before: "\n### ", after: "\n" },
                  { label: "CODE", before: "\n```ts\n", after: "\n```\n" },
                  { label: "TABLE", before: "\n| Col A | Col B |\n| --- | --- |\n| Val 1 | Val 2 |\n", after: "" },
                  { label: "QUOTE", before: "\n> ", after: "\n" },
                  { label: "LIST", before: "\n- ", after: "" },
                  { label: "LINK", before: "[", after: "](https://)" },
                  { label: "HR", before: "\n---\n", after: "" },
                ].map((tool) => (
                  <button
                    key={tool.label}
                    type="button"
                    onClick={() => insertMarkdown(tool.before, tool.after)}
                    class="px-2.5 py-1 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[10px] text-[#F4F3EF] cursor-pointer"
                  >
                    {tool.label}
                  </button>
                ))}

                <label class="px-2.5 py-1 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[10px] text-[#D9261C] cursor-pointer">
                  + IMG
                  <input
                    type="file"
                    accept="image/*"
                    class="hidden"
                    onChange={(e) => {
                      const f = (e.target as HTMLInputElement).files?.[0];
                      if (f) handleImageUpload(f, "inline");
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setShowMediaPicker(!showMediaPicker);
                    setShowLinkPicker(false);
                  }}
                  class="px-2.5 py-1 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[10px] text-[#F4F3EF] cursor-pointer"
                >
                  MEDIA ({mediaLibraryUrls.length})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowLinkPicker(!showLinkPicker);
                    setShowMediaPicker(false);
                  }}
                  class="px-2.5 py-1 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[10px] text-[#F4F3EF] cursor-pointer"
                >
                  + INTERNAL LINK
                </button>
              </div>

              <span class="font-mono text-[10px] text-[#8A8985] tabular-nums">
                {liveMetrics.toc.length} SECTIONS
              </span>
            </div>

            {showMediaPicker && (
              <div class="p-3 border-b border-[#2B2B2B] bg-[#171717] space-y-2">
                <div class="font-mono text-[10px] uppercase text-[#8A8985]">
                  CLICK IMAGE TO INSERT INTO MARKDOWN
                </div>
                <div class="flex gap-2 overflow-x-auto pb-1">
                  {mediaLibraryUrls.length === 0 ? (
                    <span class="font-mono text-[10px] text-[#8A8985]">No uploaded images in library yet.</span>
                  ) : (
                    mediaLibraryUrls.map((url) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => {
                          insertMarkdown(`\n![Image](${url})\n`, "");
                          setShowMediaPicker(false);
                        }}
                        class="shrink-0 w-24 h-16 border border-[#2B2B2B] hover:border-[#D9261C] overflow-hidden cursor-pointer"
                      >
                        <img src={url} alt="Media item" class="w-full h-full object-cover" />
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {showLinkPicker && (
              <div class="p-3 border-b border-[#2B2B2B] bg-[#171717] space-y-2">
                <div class="font-mono text-[10px] uppercase text-[#8A8985]">
                  INSERT INTERNAL ARTICLE LINK
                </div>
                <div class="flex flex-wrap gap-1.5">
                  {allPosts
                    .filter((p) => p.slug !== slug)
                    .slice(0, 12)
                    .map((p) => (
                      <button
                        key={p.slug}
                        type="button"
                        onClick={() => {
                          insertMarkdown(`[${p.title}](/blog/${p.slug})`, "");
                          setShowLinkPicker(false);
                        }}
                        class="px-2.5 py-1 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[10px] text-[#F4F3EF] cursor-pointer"
                      >
                        {p.title.slice(0, 42)}
                      </button>
                    ))}
                </div>
              </div>
            )}

            <div class={viewMode === "split" ? "grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#2B2B2B]" : ""}>
              <textarea
                ref={textareaRef}
                rows={18}
                value={body}
                onInput={(e) => setBody((e.target as HTMLTextAreaElement).value)}
                placeholder="## Architecture Overview&#10;&#10;Write markdown here..."
                class="w-full bg-[#111111] p-4 font-mono text-xs sm:text-sm text-[#F4F3EF] focus:outline-none leading-relaxed min-h-[420px]"
              />

              {viewMode === "split" && (
                <div
                  class="p-5 bg-[#111111] max-h-[520px] overflow-y-auto kinbo-prose text-sm text-[#F4F3EF]/90 leading-relaxed space-y-4"
                  dangerouslySetInnerHTML={{ __html: liveMetrics.renderedHtml }}
                />
              )}
            </div>
          </div>

          {/* Publishing Options */}
          <div class="grid grid-cols-1 sm:grid-cols-4 gap-4 border border-[#2B2B2B] bg-[#111111] p-4">
            <div>
              <label class="block font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] mb-1.5">
                STATUS
              </label>
              <select
                value={status}
                onChange={(e) => setStatus((e.target as HTMLSelectElement).value as PostStatus)}
                class="w-full bg-[#171717] border border-[#2B2B2B] px-3 py-2 font-mono text-xs text-[#F4F3EF]"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div>
              <label class="block font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] mb-1.5">
                PUBLISH DATE
              </label>
              <input
                type="date"
                value={date}
                onInput={(e) => setDate((e.target as HTMLInputElement).value)}
                class="w-full bg-[#171717] border border-[#2B2B2B] px-3 py-2 font-mono text-xs text-[#F4F3EF]"
              />
            </div>

            <div>
              <label class="block font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] mb-1.5">
                AUTHOR
              </label>
              <input
                type="text"
                value={author}
                onInput={(e) => setAuthor((e.target as HTMLInputElement).value)}
                class="w-full bg-[#171717] border border-[#2B2B2B] px-3 py-2 font-mono text-xs text-[#F4F3EF]"
              />
            </div>

            <div class="flex items-end">
              <label class="flex items-center gap-2.5 px-3 py-2 bg-[#171717] border border-[#2B2B2B] w-full cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured((e.target as HTMLInputElement).checked)}
                  class="accent-[#D9261C]"
                />
                <span class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF]">
                  FEATURED HERO
                </span>
              </label>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

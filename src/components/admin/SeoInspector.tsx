import { useMemo, useState } from "preact/hooks";

export interface SeoAuditInput {
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  category: string;
  coverImage?: string;
  metaTitle?: string;
  metaDescription?: string;
  ogImage?: string;
  tags?: string[];
  focusKeyword?: string;
}

export interface SeoCheckResult {
  id: string;
  label: string;
  passed: boolean;
  blocker?: boolean;
  points: number;
  maxPoints: number;
  detail: string;
}

export function evaluatePostSeo(input: SeoAuditInput): {
  score: number;
  blockers: string[];
  checks: SeoCheckResult[];
  wordCount: number;
  headingCount: number;
} {
  const effectiveTitle = (input.metaTitle || input.title || "").trim();
  const effectiveDesc = (input.metaDescription || input.excerpt || "").trim();
  const body = input.body || "";
  const words = body.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const headings = body.match(/^#{2,3}\s+.+$/gm) || [];
  const headingCount = headings.length;
  const images = Array.from(body.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g));
  const missingAlt = images.some((m) => !m[1] || !m[1].trim());
  const hasLinks = /\[[^\]]+\]\([^)]+\)/.test(body);
  const hasStructuredBlocks = /(^[-*]\s|^\d+\.\s|^\|.+\||```)/m.test(body);
  const first60Words = words.slice(0, 60).join(" ");
  const hasDirectAnswer = first60Words.length >= 120;
  const kw = (input.focusKeyword || "").trim().toLowerCase();

  const slugValid = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug || "") && (input.slug || "").length <= 65;

  const blockers: string[] = [];
  if (!slugValid) blockers.push("Invalid or missing URL slug");
  if (effectiveTitle.length < 15 || effectiveTitle.length > 68) blockers.push("Title should be 15-68 characters");
  if (effectiveDesc.length > 165) blockers.push("Meta description exceeds 165 characters");
  if (missingAlt) blockers.push("Inline image is missing alt text");

  let kwDensity = 0;
  if (kw && wordCount > 0) {
    const matches = body.toLowerCase().split(kw).length - 1;
    kwDensity = (matches / wordCount) * 100;
    if (kwDensity > 2.5) blockers.push(`Keyword density too high (${kwDensity.toFixed(1)}% > 2.5%)`);
  }

  const checks: SeoCheckResult[] = [
    {
      id: "title-len",
      label: "Title Length (35-68 chars)",
      passed: effectiveTitle.length >= 35 && effectiveTitle.length <= 68,
      blocker: effectiveTitle.length < 15 || effectiveTitle.length > 68,
      points: effectiveTitle.length >= 35 && effectiveTitle.length <= 68 ? 15 : effectiveTitle.length > 0 ? 7 : 0,
      maxPoints: 15,
      detail: `${effectiveTitle.length} chars`,
    },
    {
      id: "desc-len",
      label: "Description (100-165 chars)",
      passed: effectiveDesc.length >= 100 && effectiveDesc.length <= 165,
      blocker: effectiveDesc.length > 165,
      points: effectiveDesc.length >= 100 && effectiveDesc.length <= 165 ? 15 : effectiveDesc.length > 30 ? 8 : 0,
      maxPoints: 15,
      detail: `${effectiveDesc.length} chars`,
    },
    {
      id: "slug",
      label: "Clean URL Slug",
      passed: slugValid,
      blocker: !slugValid,
      points: slugValid ? 10 : 0,
      maxPoints: 10,
      detail: input.slug ? `/blog/${input.slug}` : "Missing slug",
    },
    {
      id: "depth",
      label: "Article Depth (300+ words)",
      passed: wordCount >= 300,
      points: wordCount >= 300 ? 15 : wordCount >= 120 ? 8 : wordCount > 0 ? 4 : 0,
      maxPoints: 15,
      detail: `${wordCount} words`,
    },
    {
      id: "headings",
      label: "Section Headings (H2/H3)",
      passed: headingCount >= 2,
      points: headingCount >= 2 ? 10 : headingCount === 1 ? 5 : 0,
      maxPoints: 10,
      detail: `${headingCount} headings`,
    },
    {
      id: "geo-answer",
      label: "GEO Direct Answer Lead",
      passed: hasDirectAnswer,
      points: hasDirectAnswer ? 10 : 0,
      maxPoints: 10,
      detail: hasDirectAnswer ? "Strong intro summary" : "Expand opening 60 words",
    },
    {
      id: "geo-structure",
      label: "Lists, Tables, or Code",
      passed: hasStructuredBlocks,
      points: hasStructuredBlocks ? 10 : 0,
      maxPoints: 10,
      detail: hasStructuredBlocks ? "Scannable blocks found" : "Add a list, table, or code",
    },
    {
      id: "media",
      label: "Cover Image & Alt Text",
      passed: Boolean(input.coverImage || input.ogImage) && !missingAlt,
      blocker: missingAlt,
      points: Boolean(input.coverImage || input.ogImage) && !missingAlt ? 10 : Boolean(input.coverImage) ? 6 : 0,
      maxPoints: 10,
      detail: missingAlt ? "Image missing alt" : input.coverImage ? "Cover set" : "No cover image",
    },
    {
      id: "links",
      label: "Reference Links",
      passed: hasLinks,
      points: hasLinks ? 5 : 0,
      maxPoints: 5,
      detail: hasLinks ? "Links present" : "Add 1+ link",
    },
  ];

  if (kw) {
    const inTitle = effectiveTitle.toLowerCase().includes(kw);
    const inBody = body.toLowerCase().includes(kw);
    checks.push({
      id: "keyword",
      label: `Keyword "${kw}"`,
      passed: inTitle && inBody && kwDensity <= 2.5,
      points: 0,
      maxPoints: 0,
      detail: `Density ${kwDensity.toFixed(1)}% | Title: ${inTitle ? "Yes" : "No"}`,
    });
  }

  const score = Math.min(100, checks.reduce((sum, c) => sum + c.points, 0));
  return { score, blockers, checks, wordCount, headingCount };
}

export default function SeoInspector(props: SeoAuditInput) {
  const [focusKeyword, setFocusKeyword] = useState(props.focusKeyword || "");
  const [serpMode, setSerpMode] = useState<"desktop" | "mobile">("desktop");

  const audit = useMemo(
    () => evaluatePostSeo({ ...props, focusKeyword }),
    [
      props.title,
      props.slug,
      props.excerpt,
      props.body,
      props.category,
      props.coverImage,
      props.metaTitle,
      props.metaDescription,
      props.ogImage,
      props.tags,
      focusKeyword,
    ]
  );

  const displayTitle = (props.metaTitle || props.title || "Untitled Article").slice(0, 65);
  const displayDesc = (props.metaDescription || props.excerpt || "Add an excerpt or meta description to preview search snippets.").slice(0, 160);
  const previewUrl = `https://kinbosoft.com/blog/${props.slug || "article-slug"}`;
  const previewImg = props.ogImage || props.coverImage;

  const jsonLdPreview = useMemo(
    () =>
      JSON.stringify(
        {
          "@context": "https://schema.org",
          "@type": "TechArticle",
          headline: displayTitle,
          description: displayDesc,
          image: previewImg || "https://kinbosoft.com/favicon.png",
          url: previewUrl,
          publisher: { "@type": "Organization", name: "KINBO TECHNOLOGIES PRIVATE LIMITED" },
        },
        null,
        2
      ),
    [displayTitle, displayDesc, previewImg, previewUrl]
  );

  return (
    <div class="space-y-6">
      {/* Hard Blockers Alert */}
      {audit.blockers.length > 0 && (
        <div class="border border-[#D9261C] bg-[#D9261C]/10 p-4 space-y-1.5">
          <div class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#D9261C] font-semibold">
            PRE-PUBLISH CHECKS ({audit.blockers.length} ITEMS TO FIX)
          </div>
          <ul class="list-disc pl-5 text-xs text-[#F4F3EF] space-y-0.5">
            {audit.blockers.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Score Header + Focus Keyword */}
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 border border-[#2B2B2B] bg-[#111111] p-5">
        <div class="lg:col-span-4 flex items-center gap-4">
          <div
            class={`w-16 h-16 border flex flex-col items-center justify-center shrink-0 tabular-nums ${
              audit.score >= 80
                ? "border-[#F4F3EF] bg-[#171717] text-[#F4F3EF]"
                : audit.score >= 50
                ? "border-[#8A8985] bg-[#171717] text-[#F4F3EF]"
                : "border-[#D9261C] bg-[#D9261C]/15 text-[#D9261C]"
            }`}
          >
            <span class="text-2xl font-bold leading-none">{audit.score}</span>
            <span class="font-mono text-[9px] uppercase text-[#8A8985] mt-1">/ 100</span>
          </div>
          <div>
            <div class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#D9261C]">
              SEO & GEO SCORE
            </div>
            <div class="text-sm font-bold text-[#F4F3EF]">
              {audit.score >= 80 ? "Ready to Publish" : audit.score >= 50 ? "Needs Polish" : "Incomplete"}
            </div>
            <div class="font-mono text-[10px] text-[#8A8985] tabular-nums">
              {audit.wordCount} WORDS · {audit.headingCount} HEADINGS
            </div>
          </div>
        </div>

        <div class="lg:col-span-8 flex flex-col justify-center">
          <label class="block font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] mb-1.5">
            TARGET KEYWORD
          </label>
          <input
            type="text"
            value={focusKeyword}
            onInput={(e) => setFocusKeyword((e.target as HTMLInputElement).value)}
            placeholder="e.g. cloudflare workers"
            class="w-full bg-[#171717] border border-[#2B2B2B] focus:border-[#D9261C] focus:outline-none px-3.5 py-2 font-mono text-xs text-[#F4F3EF]"
          />
        </div>
      </div>

      {/* Checklist Grid */}
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {audit.checks.map((c) => (
          <div
            key={c.id}
            class={`p-3 border bg-[#111111] ${c.passed ? "border-[#2B2B2B]" : "border-[#D9261C]"}`}
          >
            <div class="flex items-center justify-between gap-2 mb-1">
              <span
                class={`font-mono text-[10px] uppercase tracking-[1px] ${
                  c.passed ? "text-[#F4F3EF]" : "text-[#D9261C]"
                }`}
              >
                {c.passed ? "[OK]" : "[FIX]"}
              </span>
              {c.maxPoints > 0 && (
                <span class="font-mono text-[10px] text-[#8A8985] tabular-nums">
                  {c.points}/{c.maxPoints}
                </span>
              )}
            </div>
            <div class="text-xs font-bold text-[#F4F3EF] mb-0.5">{c.label}</div>
            <div class="font-mono text-[10px] text-[#8A8985] truncate">{c.detail}</div>
          </div>
        ))}
      </div>

      {/* SERP & Social Card Previews */}
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="border border-[#2B2B2B] bg-[#111111] p-5 space-y-4">
          <div class="flex items-center justify-between pb-3 border-b border-[#2B2B2B]">
            <span class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#D9261C]">
              GOOGLE SEARCH PREVIEW
            </span>
            <div class="flex gap-1">
              {(["desktop", "mobile"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSerpMode(m)}
                  class={`px-2 py-0.5 border font-mono text-[10px] uppercase cursor-pointer ${
                    serpMode === m
                      ? "bg-[#D9261C] border-[#D9261C] text-[#F4F3EF]"
                      : "bg-[#171717] border-[#2B2B2B] text-[#8A8985]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div class={serpMode === "mobile" ? "max-w-[340px]" : "w-full"}>
            <div class="font-mono text-[11px] text-[#8A8985] truncate mb-1">{previewUrl}</div>
            <div class="text-lg font-bold text-[#F4F3EF] leading-snug mb-1.5">{displayTitle}</div>
            <p class="text-xs text-[#8A8985] leading-relaxed">{displayDesc}</p>
          </div>
        </div>

        <div class="border border-[#2B2B2B] bg-[#111111] p-5 space-y-3">
          <div class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#F4F3EF] pb-3 border-b border-[#2B2B2B]">
            SOCIAL SHARE CARD
          </div>
          <div class="border border-[#2B2B2B] bg-[#171717] overflow-hidden">
            {previewImg ? (
              <img src={previewImg} alt="OG preview" class="w-full h-36 object-cover border-b border-[#2B2B2B]" />
            ) : (
              <div class="w-full h-28 bg-[#111111] border-b border-[#2B2B2B] flex items-center justify-center font-mono text-[10px] text-[#8A8985]">
                NO IMAGE SET
              </div>
            )}
            <div class="p-3">
              <div class="font-mono text-[10px] uppercase text-[#8A8985] mb-1">KINBOSOFT.COM</div>
              <div class="text-sm font-bold text-[#F4F3EF] line-clamp-1 mb-1">{displayTitle}</div>
              <div class="text-xs text-[#8A8985] line-clamp-2">{displayDesc}</div>
            </div>
          </div>
        </div>
      </div>

      {/* JSON-LD Output Preview */}
      <div class="border border-[#2B2B2B] bg-[#111111] p-4 space-y-2">
        <div class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985]">
          SCHEMA.ORG JSON-LD PREVIEW
        </div>
        <pre class="text-[11px] font-mono text-[#F4F3EF]/85 overflow-x-auto">{jsonLdPreview}</pre>
      </div>
    </div>
  );
}

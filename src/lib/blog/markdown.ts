import { marked, Renderer } from "marked";
import type { TableOfContentsItem } from "./types";

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function calculateReadTime(markdown: string): number {
  const words = (markdown || "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function extractTableOfContents(markdown: string): TableOfContentsItem[] {
  const items: TableOfContentsItem[] = [];
  const seen = new Map<string, number>();
  const lines = (markdown || "").split(/\r?\n/);
  let inCodeBlock = false;

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = /^(#{2,3})\s+(.+)$/.exec(line.trim());
    if (!match) continue;

    const level = match[1].length as 2 | 3;
    const rawText = match[2].replace(/\s+#*$/, "").trim();
    let id = slugifyHeading(rawText);
    const count = seen.get(id) ?? 0;
    seen.set(id, count + 1);
    if (count > 0) id = `${id}-${count}`;

    items.push({ id, text: rawText, level });
  }

  return items;
}

export async function renderArticleMarkdown(markdown: string): Promise<{
  html: string;
  toc: TableOfContentsItem[];
  readTime: number;
}> {
  const toc = extractTableOfContents(markdown);
  const readTime = calculateReadTime(markdown);
  const seenIds = new Map<string, number>();

  const renderer = new Renderer();

  renderer.heading = ({ tokens, depth }) => {
    const text = renderer.parser.parseInline(tokens);
    const plain = text.replace(/<[^>]+>/g, "");
    let id = slugifyHeading(plain);
    const count = seenIds.get(id) ?? 0;
    seenIds.set(id, count + 1);
    if (count > 0) id = `${id}-${count}`;

    const tag = `h${depth}`;
    if (depth === 2 || depth === 3) {
      return `<${tag} id="${id}" class="scroll-mt-24 group flex items-center gap-2">
        <span>${text}</span>
        <a href="#${id}" aria-label="Link to section ${plain}" class="opacity-0 group-hover:opacity-100 text-[#D9261C] font-mono text-xs transition-opacity">#</a>
      </${tag}>`;
    }
    return `<${tag} id="${id}">${text}</${tag}>`;
  };

  renderer.code = ({ text, lang }) => {
    const language = (lang || "text").toUpperCase();
    const escaped = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return `<div class="kinbo-code-block my-6 border border-[#2B2B2B] bg-[#111111]">
      <div class="flex items-center justify-between px-4 py-2 border-b border-[#2B2B2B] bg-[#171717]">
        <span class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#8A8985]">${language}</span>
        <button type="button" data-copy-code class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] hover:text-[#D9261C] transition-colors cursor-pointer">COPY</button>
      </div>
      <pre class="p-4 overflow-x-auto text-xs sm:text-sm font-mono text-[#F4F3EF] m-0"><code>${escaped}</code></pre>
    </div>`;
  };

  renderer.image = ({ href, title, text }) => {
    const alt = text || "";
    const caption = title || text || "";
    return `<figure class="my-8 border border-[#2B2B2B] bg-[#171717]">
      <img src="${href}" alt="${alt}" loading="lazy" class="w-full h-auto object-cover block" />
      ${caption ? `<figcaption class="px-4 py-2.5 border-t border-[#2B2B2B] font-mono text-[11px] uppercase tracking-[1.2px] text-[#8A8985]">${caption}</figcaption>` : ""}
    </figure>`;
  };

  const html = await marked(markdown || "", { renderer, gfm: true, breaks: false });
  return { html, toc, readTime };
}

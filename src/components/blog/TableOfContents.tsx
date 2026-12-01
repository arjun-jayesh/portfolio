import { useState } from "preact/hooks";
import type { TableOfContentsItem } from "../../lib/blog/types";

interface TableOfContentsProps {
  items: TableOfContentsItem[];
}

export default function TableOfContents({ items }: TableOfContentsProps) {
  const [open, setOpen] = useState(true);

  if (!items || items.length === 0) return null;

  return (
    <nav
      id="toc"
      aria-label="Table of Contents"
      class="mb-10 border border-[#2B2B2B] bg-[#171717]"
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        class="w-full px-5 py-3.5 flex items-center justify-between border-b border-[#2B2B2B] text-left cursor-pointer hover:bg-[#242424]/40 transition-colors"
      >
        <span class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#D9261C] font-semibold">
          01 // TABLE OF CONTENTS ({items.length})
        </span>
        <span class="font-mono text-xs text-[#8A8985]">{open ? "−" : "+"}</span>
      </button>

      {open && (
        <ol class="p-5 space-y-2">
          {items.map((item, idx) => (
            <li
              key={item.id}
              class={item.level === 3 ? "pl-5" : ""}
            >
              <a
                href={`#${item.id}`}
                class="flex items-baseline gap-2.5 text-xs sm:text-sm text-[#F4F3EF]/80 hover:text-[#D9261C] transition-colors"
              >
                <span class="font-mono text-[10px] text-[#8A8985] tabular-nums shrink-0">
                  {String(idx + 1).padStart(2, "0")}.
                </span>
                <span>{item.text}</span>
              </a>
            </li>
          ))}
        </ol>
      )}
    </nav>
  );
}

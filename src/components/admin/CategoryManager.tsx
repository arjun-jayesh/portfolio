import { useState } from "preact/hooks";
import type { Category, CategoryNode } from "../../lib/blog/types";

interface CategoryManagerProps {
  flat: Category[];
  tree: CategoryNode[];
  onRefresh: () => void;
}

export default function CategoryManager({ flat, tree, onRefresh }: CategoryManagerProps) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [parentId, setParentId] = useState<string>("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function handleNameInput(val: string) {
    setName(val);
    setSlug(
      val
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-")
    );
  }

  async function handleCreate(e: Event) {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/blog/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim(),
          parent_id: parentId || null,
          description: description.trim() || null,
          sort_order: Number(sortOrder) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create category");
      setName("");
      setSlug("");
      setParentId("");
      setDescription("");
      setSortOrder(0);
      onRefresh();
    } catch (e: any) {
      setError(e.message || "Error saving category");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, catName: string) {
    if (!confirm(`Delete category "${catName}"?`)) return;
    try {
      const res = await fetch(`/api/blog/categories?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Delete failed");
      }
      onRefresh();
    } catch (e: any) {
      setError(e.message || "Delete failed");
    }
  }

  function renderTree(nodes: CategoryNode[], depth = 0, trail: string[] = []) {
    return nodes.map((node) => {
      const currentTrail = [...trail, node.name];
      return (
        <div key={node.id}>
          <div
            class="flex items-center justify-between py-2.5 px-3 border-b border-[#2B2B2B] hover:bg-[#111111]/60"
            style={{ paddingLeft: `${12 + depth * 20}px` }}
          >
            <div>
              <div class="flex items-center gap-2">
                <span class="font-mono text-[10px] text-[#D9261C]">
                  {node.children.length > 0 ? "▸" : "└"}
                </span>
                <span class="text-sm font-bold text-[#F4F3EF]">{node.name}</span>
                <span class="font-mono text-[10px] text-[#8A8985] tabular-nums">
                  ({node.post_count ?? 0})
                </span>
              </div>
              <div class="font-mono text-[10px] text-[#8A8985] mt-0.5 pl-4">
                HOME &gt; {currentTrail.join(" > ").toUpperCase()}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleDelete(node.id, node.name)}
              class="px-2.5 py-1 border border-[#2B2B2B] hover:border-[#D9261C] font-mono text-[10px] uppercase text-[#D9261C] cursor-pointer"
            >
              DELETE
            </button>
          </div>
          {node.children.length > 0 && renderTree(node.children, depth + 1, currentTrail)}
        </div>
      );
    });
  }

  return (
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Create Form */}
      <form
        onSubmit={handleCreate}
        class="lg:col-span-5 border border-[#2B2B2B] bg-[#171717] p-5 space-y-4 h-fit"
      >
        <div class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#D9261C] font-semibold pb-3 border-b border-[#2B2B2B]">
          ADD CATEGORY / SUBCATEGORY
        </div>

        {error && (
          <div class="p-2.5 bg-[#D9261C]/15 border border-[#D9261C] font-mono text-[11px] text-[#F4F3EF]">
            {error}
          </div>
        )}

        <div>
          <label class="block font-mono text-[10px] uppercase text-[#8A8985] mb-1">NAME *</label>
          <input
            type="text"
            required
            value={name}
            onInput={(e) => handleNameInput((e.target as HTMLInputElement).value)}
            placeholder="e.g. Microservices"
            class="w-full bg-[#111111] border border-[#2B2B2B] px-3 py-2 text-xs text-[#F4F3EF]"
          />
        </div>

        <div>
          <label class="block font-mono text-[10px] uppercase text-[#8A8985] mb-1">SLUG *</label>
          <input
            type="text"
            required
            value={slug}
            onInput={(e) => setSlug((e.target as HTMLInputElement).value)}
            class="w-full bg-[#111111] border border-[#2B2B2B] px-3 py-2 font-mono text-xs text-[#F4F3EF]"
          />
        </div>

        <div>
          <label class="block font-mono text-[10px] uppercase text-[#8A8985] mb-1">
            PARENT CATEGORY (OPTIONAL)
          </label>
          <select
            value={parentId}
            onChange={(e) => setParentId((e.target as HTMLSelectElement).value)}
            class="w-full bg-[#111111] border border-[#2B2B2B] px-3 py-2 font-mono text-xs text-[#F4F3EF]"
          >
            <option value="">None (Root Category)</option>
            {flat.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label class="block font-mono text-[10px] uppercase text-[#8A8985] mb-1">
            SORT ORDER
          </label>
          <input
            type="number"
            value={sortOrder}
            onInput={(e) => setSortOrder(Number((e.target as HTMLInputElement).value))}
            class="w-full bg-[#111111] border border-[#2B2B2B] px-3 py-2 font-mono text-xs text-[#F4F3EF]"
          />
        </div>

        <div>
          <label class="block font-mono text-[10px] uppercase text-[#8A8985] mb-1">
            DESCRIPTION
          </label>
          <textarea
            rows={2}
            value={description}
            onInput={(e) => setDescription((e.target as HTMLTextAreaElement).value)}
            class="w-full bg-[#111111] border border-[#2B2B2B] p-2.5 text-xs text-[#F4F3EF]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          class="w-full py-2.5 bg-[#D9261C] hover:bg-[#B81D14] font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] font-semibold cursor-pointer disabled:opacity-50"
        >
          {saving ? "SAVING..." : "+ SAVE CATEGORY"}
        </button>
      </form>

      {/* Tree View */}
      <div class="lg:col-span-7 border border-[#2B2B2B] bg-[#171717]">
        <div class="px-4 py-3 border-b border-[#2B2B2B] font-mono text-[11px] uppercase tracking-[1.2px] text-[#F4F3EF] font-semibold flex items-center justify-between">
          <span>CATEGORY HIERARCHY TREE</span>
          <span class="text-[#8A8985] tabular-nums">{flat.length} TOTAL</span>
        </div>
        <div>{tree.length > 0 ? renderTree(tree) : <div class="p-6 font-mono text-xs text-[#8A8985]">No categories defined.</div>}</div>
      </div>
    </div>
  );
}

import { getCollection } from "astro:content";
import { supabase, supabaseAdmin } from "../supabase";
import { verifyAdminSessionToken } from "../auth";
import { calculateReadTime, extractTableOfContents } from "./markdown";
import type { BlogPost, Category, CategoryNode, BlogComment } from "./types";

const DEFAULT_CATEGORIES: Category[] = [
  { id: "cat-software", name: "Software", slug: "software", parent_id: null, sort_order: 1, description: "Systems engineering and production code." },
  { id: "cat-research", name: "Research", slug: "research", parent_id: null, sort_order: 2, description: "Applied R&D and formal systems exploration." },
  { id: "cat-automation", name: "Automation", slug: "automation", parent_id: null, sort_order: 3, description: "Workflow pipelines and deterministic schedulers." },
  { id: "cat-architecture", name: "Architecture", slug: "architecture", parent_id: null, sort_order: 4, description: "Distributed systems and database design." },
  { id: "cat-infrastructure", name: "Infrastructure", slug: "infrastructure", parent_id: null, sort_order: 5, description: "Cloud topology and zero-downtime ops." },
  { id: "cat-ai-ml", name: "AI & ML", slug: "ai-ml", parent_id: null, sort_order: 6, description: "Applied intelligence and inference pipelines." },
];

export function formatPostDate(raw: string | Date): string {
  const d = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function normalizeDbPost(row: Record<string, any>): BlogPost {
  const rawDate = row.date ? new Date(row.date).toISOString() : new Date().toISOString();
  const body = row.body || "";
  return {
    slug: row.slug,
    title: row.title || "Untitled",
    excerpt: row.excerpt || "",
    body,
    category: row.category || "Software",
    subcategory: row.subcategory ?? null,
    tags: Array.isArray(row.tags) ? row.tags : [],
    author: row.author || "Arjun Jayesh",
    author_avatar: row.author_avatar ?? null,
    date: formatPostDate(rawDate),
    rawDate,
    read_time: typeof row.read_time === "number" && row.read_time > 0 ? row.read_time : calculateReadTime(body),
    cover_image: row.cover_image ?? null,
    featured: Boolean(row.featured),
    status: row.status || "published",
    views: typeof row.views === "number" ? row.views : 0,
    likes: typeof row.likes === "number" ? row.likes : 0,
    meta_title: row.meta_title ?? null,
    meta_description: row.meta_description ?? null,
    og_image: row.og_image ?? null,
    table_of_contents: Array.isArray(row.table_of_contents) && row.table_of_contents.length > 0
      ? row.table_of_contents
      : extractTableOfContents(body),
    related_slugs: Array.isArray(row.related_slugs) ? row.related_slugs : [],
    comment_count: typeof row.comment_count === "number" ? row.comment_count : 0,
  };
}

export async function getPublishedPosts(): Promise<BlogPost[]> {
  let posts: BlogPost[] = [];

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .order("date", { ascending: false });

      if (!error && data && data.length > 0) {
        posts = data
          .filter((row) => !row.status || row.status === "published")
          .map(normalizeDbPost);
      }
    } catch (err) {
      console.error("Supabase blog fetch failed, falling back to MDX:", err);
    }
  }

  if (posts.length === 0) {
    try {
      const mdxPosts = await getCollection("blog");
      posts = mdxPosts
        .sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
        .map((entry, idx) => ({
          slug: entry.slug,
          title: entry.data.title,
          excerpt: entry.data.excerpt,
          body: entry.body || "",
          category: entry.data.category,
          subcategory: null,
          tags: [entry.data.category.toLowerCase()],
          author: "Arjun Jayesh",
          author_avatar: null,
          date: formatPostDate(entry.data.date),
          rawDate: entry.data.date.toISOString(),
          read_time: calculateReadTime(entry.body || ""),
          cover_image: entry.data.image ?? null,
          featured: idx === 0,
          status: "published",
          views: 0,
          likes: 0,
          meta_title: null,
          meta_description: null,
          og_image: entry.data.image ?? null,
          table_of_contents: extractTableOfContents(entry.body || ""),
          related_slugs: [],
          comment_count: 0,
        }));
    } catch (err) {
      console.error("MDX collection fetch failed:", err);
    }
  }

  return posts;
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  if (supabase && slug) {
    try {
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (!error && data) {
        return normalizeDbPost(data);
      }
    } catch (err) {
      console.error("Supabase single post fetch error:", err);
    }
  }

  const mdxPosts = await getPublishedPosts();
  return mdxPosts.find((p) => p.slug === slug) ?? null;
}

export function buildCategoryTree(categories: Category[], posts: BlogPost[] = []): CategoryNode[] {
  const countMap = new Map<string, number>();
  for (const post of posts) {
    const key = post.category.toLowerCase();
    countMap.set(key, (countMap.get(key) ?? 0) + 1);
    if (post.subcategory) {
      const subKey = post.subcategory.toLowerCase();
      countMap.set(subKey, (countMap.get(subKey) ?? 0) + 1);
    }
  }

  const nodeMap = new Map<string, CategoryNode>();
  for (const cat of categories) {
    nodeMap.set(cat.id, {
      ...cat,
      post_count: countMap.get(cat.name.toLowerCase()) ?? countMap.get(cat.slug.toLowerCase()) ?? cat.post_count ?? 0,
      children: [],
    });
  }

  const roots: CategoryNode[] = [];
  for (const node of nodeMap.values()) {
    if (node.parent_id && nodeMap.has(node.parent_id)) {
      nodeMap.get(node.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortNodes = (nodes: CategoryNode[]) => {
    nodes.sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
    nodes.forEach((n) => sortNodes(n.children));
  };
  sortNodes(roots);
  return roots;
}

export async function getCategories(posts: BlogPost[] = []): Promise<{ flat: Category[]; tree: CategoryNode[] }> {
  let flat: Category[] = [];
  const client = supabaseAdmin || supabase;

  if (client) {
    try {
      const { data, error } = await client
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true });

      if (!error && data && data.length > 0) {
        flat = data as Category[];
      }
    } catch {
      // Categories table may not be migrated yet; fall back cleanly
    }
  }

  if (flat.length === 0) {
    flat = DEFAULT_CATEGORIES;
  }

  const tree = buildCategoryTree(flat, posts);
  return { flat, tree };
}

export async function getApprovedComments(postSlug: string): Promise<BlogComment[]> {
  if (!supabase || !postSlug) return [];
  try {
    const { data, error } = await supabase
      .from("blog_comments")
      .select("*")
      .eq("post_slug", postSlug)
      .eq("status", "approved")
      .order("created_at", { ascending: false });

    if (error || !data) return [];
    return data as BlogComment[];
  } catch {
    return [];
  }
}

export async function isAdminAuthenticated(request: Request): Promise<boolean> {
  const cookieHeader = request.headers.get("cookie") || "";
  const match = /(?:^|;\s*)admin_session=([^;]+)/.exec(cookieHeader);
  if (!match?.[1]) return false;
  return verifyAdminSessionToken(decodeURIComponent(match[1]));
}

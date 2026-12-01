import { supabaseAdmin } from "../../lib/supabase";
import { calculateReadTime, extractTableOfContents } from "../../lib/blog/markdown";
import { isAdminAuthenticated, normalizeDbPost } from "../../lib/blog/queries";

export const prerender = false;

export async function GET({ request }: { request: Request }) {
  try {
    if (!supabaseAdmin) {
      return new Response(
        JSON.stringify({
          error: "Supabase client not initialized.",
          details: "Check PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.",
        }),
        { status: 500 }
      );
    }

    const url = new URL(request.url);
    const statusFilter = url.searchParams.get("status");
    const categoryFilter = url.searchParams.get("category");
    const search = url.searchParams.get("q")?.trim().toLowerCase();
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") || 50)));
    const offset = Math.max(0, Number(url.searchParams.get("offset") || 0));

    let query = supabaseAdmin
      .from("posts")
      .select("*")
      .order("date", { ascending: false });

    if (categoryFilter && categoryFilter !== "All") {
      query = query.eq("category", categoryFilter);
    }

    const { data, error } = await query;
    if (error) throw error;

    let posts = (data || []).map(normalizeDbPost);

    if (statusFilter && statusFilter !== "all") {
      posts = posts.filter((p) => p.status === statusFilter);
    }
    if (search) {
      posts = posts.filter(
        (p) =>
          p.title.toLowerCase().includes(search) ||
          p.excerpt.toLowerCase().includes(search) ||
          p.tags.some((t) => t.toLowerCase().includes(search))
      );
    }

    const total = posts.length;
    const paginated = posts.slice(offset, offset + limit);

    // Return array directly if no pagination params were passed (backward compatible with existing AdminInterface)
    if (!url.searchParams.has("limit") && !url.searchParams.has("offset") && !url.searchParams.has("paginated")) {
      return new Response(JSON.stringify(paginated), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({ posts: paginated, total, limit, offset }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (e: any) {
    console.error("API Blog GET Error:", e);
    return new Response(
      JSON.stringify({ error: "Internal Server Error", message: e.message }),
      { status: 500 }
    );
  }
}

export async function POST({ request }: { request: Request }) {
  try {
    if (!(await isAdminAuthenticated(request))) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
    if (!supabaseAdmin) {
      return new Response(JSON.stringify({ error: "Supabase client not initialized." }), { status: 500 });
    }

    const payload = await request.json();
    const {
      slug,
      title,
      category,
      subcategory,
      tags,
      author,
      author_avatar,
      date,
      excerpt,
      body,
      cover_image,
      featured,
      status,
      meta_title,
      meta_description,
      og_image,
      related_slugs,
    } = payload;

    if (!slug || !title) {
      return new Response(JSON.stringify({ error: "Slug and title are required." }), { status: 400 });
    }

    const read_time = calculateReadTime(body || "");
    const table_of_contents = extractTableOfContents(body || "");

    const fullRecord: Record<string, any> = {
      slug,
      title,
      category: category || "Software",
      subcategory: subcategory || null,
      tags: Array.isArray(tags) ? tags : [],
      author: author || "Arjun Jayesh",
      author_avatar: author_avatar || null,
      date: date || new Date().toISOString(),
      excerpt: excerpt || "",
      body: body || "",
      cover_image: cover_image || null,
      read_time,
      featured: Boolean(featured),
      status: status || "published",
      meta_title: meta_title || null,
      meta_description: meta_description || null,
      og_image: og_image || cover_image || null,
      table_of_contents,
      related_slugs: Array.isArray(related_slugs) ? related_slugs : [],
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabaseAdmin.from("posts").upsert(fullRecord);

    // Fallback if v2 columns haven't been migrated in Supabase yet
    if (error && error.message?.includes("column")) {
      const { error: fallbackErr } = await supabaseAdmin.from("posts").upsert({
        slug,
        title,
        category: category || "Software",
        date: date || new Date().toISOString(),
        excerpt: excerpt || "",
        body: body || "",
        updated_at: new Date().toISOString(),
      });
      if (fallbackErr) throw fallbackErr;
      return new Response(
        JSON.stringify({ success: true, warning: "Saved base fields; run supabase_blog_v2.sql for full v2 fields." }),
        { status: 200 }
      );
    }

    if (error) throw error;
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (e: any) {
    console.error("API Blog POST Error:", e);
    return new Response(
      JSON.stringify({ error: "Internal Server Error", message: e.message }),
      { status: 500 }
    );
  }
}

export async function DELETE({ request }: { request: Request }) {
  try {
    if (!(await isAdminAuthenticated(request))) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
    if (!supabaseAdmin) {
      return new Response(JSON.stringify({ error: "Supabase client not initialized." }), { status: 500 });
    }

    const url = new URL(request.url);
    const slug = url.searchParams.get("slug");
    if (!slug) return new Response(JSON.stringify({ error: "Missing slug" }), { status: 400 });

    const { error } = await supabaseAdmin.from("posts").delete().eq("slug", slug);
    if (error) throw error;

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (e: any) {
    console.error("API Blog DELETE Error:", e);
    return new Response(
      JSON.stringify({ error: "Internal Server Error", message: e.message }),
      { status: 500 }
    );
  }
}

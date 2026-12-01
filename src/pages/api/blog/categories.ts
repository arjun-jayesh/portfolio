import { supabaseAdmin } from "../../../lib/supabase";
import { getCategories, getPublishedPosts, isAdminAuthenticated } from "../../../lib/blog/queries";

export const prerender = false;

export async function GET() {
  try {
    const posts = await getPublishedPosts();
    const { flat, tree } = await getCategories(posts);
    return new Response(JSON.stringify({ flat, tree }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || "Failed to load categories" }), { status: 500 });
  }
}

export async function POST({ request }: { request: Request }) {
  try {
    if (!(await isAdminAuthenticated(request))) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
    if (!supabaseAdmin) {
      return new Response(JSON.stringify({ error: "Supabase not initialized" }), { status: 500 });
    }

    const { id, name, slug, parent_id, description, icon, sort_order } = await request.json();
    if (!name || !slug) {
      return new Response(JSON.stringify({ error: "Name and slug are required" }), { status: 400 });
    }

    const record: Record<string, any> = {
      name: String(name).trim(),
      slug: String(slug).trim().toLowerCase(),
      parent_id: parent_id || null,
      description: description || null,
      icon: icon || null,
      sort_order: typeof sort_order === "number" ? sort_order : 0,
    };
    if (id) record.id = id;

    const { data, error } = await supabaseAdmin
      .from("categories")
      .upsert(record)
      .select()
      .single();

    if (error) throw error;
    return new Response(JSON.stringify({ success: true, category: data }), { status: 200 });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || "Failed to save category" }), { status: 500 });
  }
}

export async function DELETE({ request }: { request: Request }) {
  try {
    if (!(await isAdminAuthenticated(request))) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
    if (!supabaseAdmin) {
      return new Response(JSON.stringify({ error: "Supabase not initialized" }), { status: 500 });
    }

    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) {
      return new Response(JSON.stringify({ error: "Missing category id" }), { status: 400 });
    }

    const { error } = await supabaseAdmin.from("categories").delete().eq("id", id);
    if (error) throw error;

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || "Failed to delete category" }), { status: 500 });
  }
}

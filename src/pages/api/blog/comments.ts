import { supabase, supabaseAdmin } from "../../../lib/supabase";
import { isAdminAuthenticated } from "../../../lib/blog/queries";

export const prerender = false;

export async function GET({ request }: { request: Request }) {
  try {
    const url = new URL(request.url);
    const slug = url.searchParams.get("slug");
    const status = url.searchParams.get("status");
    const adminMode = url.searchParams.get("admin") === "1" && (await isAdminAuthenticated(request));

    const client = adminMode ? supabaseAdmin : supabase;
    if (!client) {
      return new Response(JSON.stringify({ comments: [] }), { status: 200 });
    }

    let query = client
      .from("blog_comments")
      .select("*")
      .order("created_at", { ascending: false });

    if (slug) query = query.eq("post_slug", slug);
    if (adminMode) {
      if (status && status !== "all") query = query.eq("status", status);
    } else {
      query = query.eq("status", "approved");
    }

    const { data, error } = await query;
    if (error) {
      // Graceful fallback if blog_comments table isn't created yet
      return new Response(JSON.stringify({ comments: [] }), { status: 200 });
    }

    return new Response(JSON.stringify({ comments: data || [] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message, comments: [] }), { status: 500 });
  }
}

export async function POST({ request }: { request: Request }) {
  try {
    if (!supabaseAdmin) {
      return new Response(JSON.stringify({ error: "Database unavailable" }), { status: 500 });
    }

    const { post_slug, parent_id, author_name, author_email, body, is_author } = await request.json();
    if (!post_slug || !author_name?.trim() || !body?.trim()) {
      return new Response(JSON.stringify({ error: "Name, post slug, and comment body are required." }), { status: 400 });
    }

    const adminPosting = Boolean(is_author) && (await isAdminAuthenticated(request));

    const { data, error } = await supabaseAdmin
      .from("blog_comments")
      .insert({
        post_slug: String(post_slug).trim(),
        parent_id: parent_id || null,
        author_name: String(author_name).trim().slice(0, 80),
        author_email: author_email ? String(author_email).trim().slice(0, 120) : null,
        is_author: adminPosting,
        body: String(body).trim().slice(0, 2000),
        status: adminPosting ? "approved" : "pending",
      })
      .select()
      .single();

    if (error) throw error;
    return new Response(JSON.stringify({ success: true, comment: data }), { status: 201 });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || "Failed to post comment" }), { status: 500 });
  }
}

export async function PATCH({ request }: { request: Request }) {
  try {
    if (!(await isAdminAuthenticated(request))) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
    if (!supabaseAdmin) {
      return new Response(JSON.stringify({ error: "Database unavailable" }), { status: 500 });
    }

    const { id, ids, status } = await request.json();
    if (!["approved", "pending", "spam"].includes(status)) {
      return new Response(JSON.stringify({ error: "Invalid status" }), { status: 400 });
    }

    if (Array.isArray(ids) && ids.length > 0) {
      const { error } = await supabaseAdmin
        .from("blog_comments")
        .update({ status })
        .in("id", ids);
      if (error) throw error;
    } else if (id) {
      const { error } = await supabaseAdmin
        .from("blog_comments")
        .update({ status })
        .eq("id", id);
      if (error) throw error;
    } else {
      return new Response(JSON.stringify({ error: "Missing comment id(s)" }), { status: 400 });
    }

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || "Failed to update comment" }), { status: 500 });
  }
}

export async function DELETE({ request }: { request: Request }) {
  try {
    if (!(await isAdminAuthenticated(request))) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
    if (!supabaseAdmin) {
      return new Response(JSON.stringify({ error: "Database unavailable" }), { status: 500 });
    }

    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const status = url.searchParams.get("status");

    if (status === "spam") {
      const { error } = await supabaseAdmin.from("blog_comments").delete().eq("status", "spam");
      if (error) throw error;
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }

    if (!id) {
      return new Response(JSON.stringify({ error: "Missing id" }), { status: 400 });
    }

    const { error } = await supabaseAdmin.from("blog_comments").delete().eq("id", id);
    if (error) throw error;

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || "Failed to delete comment" }), { status: 500 });
  }
}

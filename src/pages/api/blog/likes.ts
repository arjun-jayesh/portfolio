import { supabaseAdmin } from "../../../lib/supabase";

export const prerender = false;

export async function POST({ request }: { request: Request }) {
  try {
    const { slug, commentId, delta = 1 } = await request.json();
    if (!supabaseAdmin) {
      return new Response(JSON.stringify({ error: "Database unavailable" }), { status: 500 });
    }

    const step = delta === -1 ? -1 : 1;

    if (commentId) {
      const { data } = await supabaseAdmin
        .from("blog_comments")
        .select("likes")
        .eq("id", commentId)
        .maybeSingle();
      const next = Math.max(0, (data?.likes ?? 0) + step);
      await supabaseAdmin.from("blog_comments").update({ likes: next }).eq("id", commentId);
      return new Response(JSON.stringify({ success: true, likes: next }), { status: 200 });
    }

    if (slug) {
      const { data } = await supabaseAdmin
        .from("posts")
        .select("likes")
        .eq("slug", slug)
        .maybeSingle();
      const next = Math.max(0, (data?.likes ?? 0) + step);
      await supabaseAdmin.from("posts").update({ likes: next }).eq("slug", slug);
      return new Response(JSON.stringify({ success: true, likes: next }), { status: 200 });
    }

    return new Response(JSON.stringify({ error: "Missing slug or commentId" }), { status: 400 });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || "Like update failed" }), { status: 500 });
  }
}

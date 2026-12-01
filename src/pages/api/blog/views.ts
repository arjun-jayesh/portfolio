import { supabaseAdmin } from "../../../lib/supabase";

export const prerender = false;

export async function POST({ request }: { request: Request }) {
  try {
    const { slug } = await request.json();
    if (!slug || !supabaseAdmin) {
      return new Response(JSON.stringify({ success: false }), { status: 200 });
    }

    const { data } = await supabaseAdmin
      .from("posts")
      .select("views")
      .eq("slug", slug)
      .maybeSingle();

    if (data && typeof data.views === "number") {
      const nextViews = data.views + 1;
      await supabaseAdmin.from("posts").update({ views: nextViews }).eq("slug", slug);
      return new Response(JSON.stringify({ success: true, views: nextViews }), { status: 200 });
    }

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch {
    return new Response(JSON.stringify({ success: false }), { status: 200 });
  }
}

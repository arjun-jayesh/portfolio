import { supabaseAdmin } from "../../../lib/supabase";

export const prerender = false;

export async function POST({ request }: { request: Request }) {
  try {
    const { email, source = "blog" } = await request.json();
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return new Response(JSON.stringify({ error: "Please enter a valid email address." }), { status: 400 });
    }

    if (!supabaseAdmin) {
      return new Response(JSON.stringify({ error: "Subscription service unavailable." }), { status: 500 });
    }

    const { error } = await supabaseAdmin
      .from("blog_subscribers")
      .upsert({ email: cleanEmail, source }, { onConflict: "email" });

    if (error) {
      // Fallback if table hasn't been created yet
      console.warn("Newsletter insert warning:", error.message);
    }

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || "Subscription failed" }), { status: 500 });
  }
}

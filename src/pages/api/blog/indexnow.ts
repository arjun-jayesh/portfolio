import { isAdminAuthenticated } from "../../../lib/blog/queries";

export const prerender = false;

export async function POST({ request }: { request: Request }) {
  try {
    if (!(await isAdminAuthenticated(request))) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    const { urls } = await request.json();
    if (!Array.isArray(urls) || urls.length === 0) {
      return new Response(JSON.stringify({ error: "No URLs provided" }), { status: 400 });
    }

    const cleanUrls = urls
      .map((u) => String(u).trim())
      .filter((u) => u.startsWith("https://kinbosoft.com/"));

    if (cleanUrls.length === 0) {
      return new Response(JSON.stringify({ error: "No valid kinbosoft.com URLs" }), { status: 400 });
    }

    const key = import.meta.env.INDEXNOW_KEY || "kinbo-indexnow-key";
    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        host: "kinbosoft.com",
        key,
        urlList: cleanUrls,
      }),
    });

    return new Response(
      JSON.stringify({
        success: response.ok,
        status: response.status,
        submitted: cleanUrls.length,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (e: unknown) {
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "IndexNow request failed" }),
      { status: 500 }
    );
  }
}

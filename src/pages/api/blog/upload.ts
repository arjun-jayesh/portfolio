import { isAdminAuthenticated } from "../../../lib/blog/queries";

export const prerender = false;

export async function POST({ request }: { request: Request }) {
  try {
    if (!(await isAdminAuthenticated(request))) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return new Response(JSON.stringify({ error: "No file provided" }), { status: 400 });
    }

    const cloudName = "dw4fmucml";
    const uploadPreset = "kinbo1";

    const uploadFormData = new FormData();
    uploadFormData.append("file", file);
    uploadFormData.append("upload_preset", uploadPreset);
    uploadFormData.append("folder", "kinbo-blog");

    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/upload`, {
      method: "POST",
      body: uploadFormData,
    });
    const data = await response.json();

    if (data.secure_url) {
      return new Response(JSON.stringify({ url: data.secure_url }), { status: 200 });
    }
    return new Response(JSON.stringify({ error: data.error?.message || "Upload failed" }), { status: 500 });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || "Upload error" }), { status: 500 });
  }
}

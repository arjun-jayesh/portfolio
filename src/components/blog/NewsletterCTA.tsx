import { useState } from "preact/hooks";

export default function NewsletterCTA() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: Event) {
    e.preventDefault();
    if (!email.trim() || status === "loading") return;

    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/blog/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), source: "blog-listing" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error || "Subscription failed. Please retry.");
        return;
      }
      setStatus("success");
      setEmail("");
      setMessage("You're subscribed.");
    } catch {
      setStatus("error");
      setMessage("Network error. Please retry.");
    }
  }

  return (
    <section
      aria-label="Engineering Newsletter Subscription"
      class="w-full border border-[#2B2B2B] bg-[#171717] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
    >
      <div class="max-w-xl">
        <span class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#D9261C] block mb-2">
          NEWSLETTER
        </span>
        <h3 class="text-xl sm:text-2xl font-bold text-[#F4F3EF] tracking-[-0.5px] mb-1.5">
          Stay up to date with Kinbo.
        </h3>
        <p class="text-xs sm:text-sm text-[#8A8985]">
          Get new articles, product notes, and engineering guides in your inbox.
        </p>
      </div>

      <div class="w-full lg:w-auto lg:min-w-[420px]">
        <form onSubmit={handleSubmit} class="flex flex-col sm:flex-row gap-2">
          <input
            type="email"
            required
            value={email}
            onInput={(e) => setEmail((e.target as HTMLInputElement).value)}
            placeholder="ENGINEER@COMPANY.COM"
            aria-label="Email address"
            disabled={status === "loading"}
            class="flex-1 bg-[#111111] border border-[#2B2B2B] focus:border-[#D9261C] focus:outline-none px-4 py-3 font-mono text-xs text-[#F4F3EF] placeholder:text-[#8A8985]"
          />
          <button
            type="submit"
            disabled={status === "loading"}
            class="px-5 py-3 bg-[#D9261C] hover:bg-[#B81D14] disabled:opacity-50 text-[#F4F3EF] font-mono text-[11px] uppercase tracking-[1.2px] font-semibold transition-colors cursor-pointer shrink-0"
          >
            {status === "loading" ? "SENDING..." : "SUBSCRIBE →"}
          </button>
        </form>

        {message && (
          <p
            role="status"
            class={`mt-2 font-mono text-[10px] uppercase tracking-[1.2px] ${
              status === "error" ? "text-[#D9261C]" : "text-[#F4F3EF]"
            }`}
          >
            {message}
          </p>
        )}
      </div>
    </section>
  );
}

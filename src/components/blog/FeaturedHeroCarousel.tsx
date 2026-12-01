import { useEffect, useState, useRef } from "preact/hooks";
import type { BlogPost } from "../../lib/blog/types";
import { getBlogCoverImage } from "../../lib/blog/coverFallback";

interface FeaturedHeroCarouselProps {
  posts: BlogPost[];
}

export default function FeaturedHeroCarousel({ posts }: FeaturedHeroCarouselProps) {
  const slides = (posts.filter((p) => p.featured).length > 0
    ? posts.filter((p) => p.featured)
    : posts
  ).slice(0, 5);

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  if (slides.length === 0) return null;

  const current = slides[activeIndex] || slides[0];

  function prevSlide() {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function nextSlide() {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }

  function onTouchStart(e: TouchEvent) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function onTouchEnd(e: TouchEvent) {
    if (touchStartX.current === null) return;
    const diff = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    if (Math.abs(diff) > 40) {
      if (diff > 0) prevSlide();
      else nextSlide();
    }
    touchStartX.current = null;
  }

  return (
    <section
      aria-label="Featured Articles"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      class="relative w-full border border-[#2B2B2B] bg-[#171717] overflow-hidden"
    >
      <div class="relative h-[340px] sm:h-[420px] lg:h-[460px] w-full bg-[#111111]">
        <img
          src={getBlogCoverImage(current)}
          alt={current.title}
          class="w-full h-full object-cover opacity-70"
        />

        {/* Swiss industrial dark gradient overlay */}
        <div class="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/70 to-transparent" />

        {/* Overlaid Editorial Content */}
        <div class="absolute inset-x-0 bottom-0 p-6 sm:p-10 flex flex-col justify-end">
          <div class="flex flex-wrap items-center gap-3 mb-3">
            <span class="px-2.5 py-1 bg-[#D9261C] text-[#F4F3EF] font-mono text-[10px] uppercase tracking-[1.2px] font-semibold">
              FEATURED // {current.category}
            </span>
            <span class="font-mono text-[11px] uppercase tracking-[1.2px] text-[#8A8985] tabular-nums">
              {current.date} · {current.read_time} MIN READ · {current.views} VIEWS
            </span>
          </div>

          <h2 class="text-2xl sm:text-4xl lg:text-[42px] font-bold text-[#F4F3EF] tracking-[-0.5px] leading-[1.12] max-w-4xl mb-3">
            <a href={`/blog/${current.slug}`} class="hover:text-[#D9261C] transition-colors">
              {current.title}
            </a>
          </h2>

          <p class="text-sm sm:text-base text-[#F4F3EF]/80 max-w-2xl line-clamp-2 mb-5">
            {current.excerpt}
          </p>

          <div class="flex items-center justify-between gap-4">
            <a
              href={`/blog/${current.slug}`}
              class="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F4F3EF] text-[#111111] hover:bg-[#D9261C] hover:text-[#F4F3EF] font-mono text-[11px] uppercase tracking-[1.2px] font-semibold transition-colors"
            >
              <span>READ ARTICLE</span>
              <span>→</span>
            </a>

            {slides.length > 1 && (
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Previous featured article"
                  class="w-10 h-10 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] text-[#F4F3EF] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="square" d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Next featured article"
                  class="w-10 h-10 bg-[#111111] border border-[#2B2B2B] hover:border-[#D9261C] text-[#F4F3EF] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="square" d="M9 18l6-6-6-6" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dot Indicators */}
      {slides.length > 1 && (
        <div class="flex items-center justify-between px-6 py-2.5 bg-[#171717] border-t border-[#2B2B2B]">
          <span class="font-mono text-[10px] uppercase tracking-[1.2px] text-[#8A8985] tabular-nums">
            0{activeIndex + 1} / 0{slides.length} FEATURED
          </span>
          <div class="flex items-center gap-2">
            {slides.map((s, idx) => (
              <button
                key={s.slug}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                class={`h-2 transition-all cursor-pointer ${
                  idx === activeIndex ? "w-6 bg-[#D9261C]" : "w-2 bg-[#3A3A3A] hover:bg-[#8A8985]"
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

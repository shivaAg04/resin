"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/format";
import type { Category } from "@/types";

/** Category chips in one scrolling row, with arrows when there's more to either side. */
export function CategoryFilter({
  categories,
  activeSlug,
}: {
  categories: Category[];
  activeSlug?: string;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    function update() {
      if (!row) return;
      setCanLeft(row.scrollLeft > 4);
      setCanRight(row.scrollLeft + row.clientWidth < row.scrollWidth - 4);
    }
    // Bring the selected chip into view (it may be far along the row).
    const active = row.querySelector<HTMLElement>("[aria-current=page]");
    if (active) row.scrollLeft = Math.max(0, active.offsetLeft - row.clientWidth / 2 + active.offsetWidth / 2);
    update();
    row.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      row.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [activeSlug]);

  if (categories.length === 0) return null;

  function scroll(direction: 1 | -1) {
    const row = rowRef.current;
    if (row) row.scrollBy({ left: direction * row.clientWidth * 0.7, behavior: "smooth" });
  }

  const chip = (active: boolean) =>
    cn(
      "shrink-0 whitespace-nowrap rounded-full border px-4 py-1.5 text-[13px] transition-colors",
      active ? "border-ink bg-ink text-cream" : "border-ink/15 bg-white text-ink-soft hover:border-ink/40 hover:text-ink",
    );
  const arrow =
    "absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink shadow-md ring-1 ring-ink/10 transition-transform hover:scale-105 active:scale-95";

  return (
    <div className="relative">
      <div
        ref={rowRef}
        className="flex gap-2 overflow-x-auto scroll-smooth px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <Link href="/products" aria-current={!activeSlug ? "page" : undefined} className={chip(!activeSlug)}>
          All
        </Link>
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/products?category=${encodeURIComponent(category.slug)}`}
            aria-current={activeSlug === category.slug ? "page" : undefined}
            className={chip(activeSlug === category.slug)}
          >
            {category.name}
          </Link>
        ))}
      </div>

      {canLeft && (
        <>
          <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-cream to-transparent" />
          <button type="button" onClick={() => scroll(-1)} aria-label="Scroll categories left" className={cn(arrow, "-left-1")}>
            <ChevronLeft className="h-4 w-4" />
          </button>
        </>
      )}
      {canRight && (
        <>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-cream to-transparent" />
          <button type="button" onClick={() => scroll(1)} aria-label="Scroll categories right" className={cn(arrow, "-right-1")}>
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}
    </div>
  );
}

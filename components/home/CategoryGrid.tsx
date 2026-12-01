import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Eyebrow } from "@/components/home/Eyebrow";
import { CategoryCard } from "@/components/categories/CategoryCard";
import type { Category } from "@/types";

/** Homepage "Shop by Category": the admin-picked cards (parents and categories), one scrolling row. */
export function CategoryGrid({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
      <div className="mb-7 flex items-end justify-between gap-4">
        <div>
          <Eyebrow>Find your kind of creation</Eyebrow>
          <h2 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">Shop by Category</h2>
        </div>
        <Link href="/categories" className="flex shrink-0 items-center gap-1 text-sm text-ink hover:text-amber-dark">
          View All <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* One row; swipe/scroll sideways for the rest (same as the homepage product rows). */}
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {categories.map((category) => (
          <CategoryCard
            key={category.id}
            category={category}
            sizes="(min-width: 1024px) 180px, (min-width: 640px) 25vw, 40vw"
            className="w-[40%] shrink-0 snap-start sm:w-[calc((100%-36px)/4)] lg:w-[calc((100%-60px)/6)]"
          />
        ))}
      </div>
    </section>
  );
}

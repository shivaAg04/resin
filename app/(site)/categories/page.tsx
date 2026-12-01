import type { Metadata } from "next";
import { Eyebrow } from "@/components/home/Eyebrow";
import { CategoryCard } from "@/components/categories/CategoryCard";
import { getCategoryDirectory } from "@/lib/data/categories";

export const metadata: Metadata = {
  title: "Shop by Category",
  description: "Browse every Spilled Colours collection — handmade resin pieces by category.",
};

export default async function CategoriesPage() {
  const categories = await getCategoryDirectory();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Eyebrow>Find your kind of creation</Eyebrow>
      <h1 className="mt-2 font-display text-4xl font-medium text-ink sm:text-5xl">Shop by Category</h1>

      {categories.length === 0 ? (
        <p className="mt-10 rounded-lg border border-dashed border-border-soft py-16 text-center text-sm text-ink-soft">
          No categories yet. Check back soon!
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {categories.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              sizes="(min-width: 1024px) 270px, (min-width: 640px) 33vw, 50vw"
            />
          ))}
        </div>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eyebrow } from "@/components/home/Eyebrow";
import { CategoryCard } from "@/components/categories/CategoryCard";
import { getParentCategoryWithChildren } from "@/lib/data/categories";

export async function generateMetadata(props: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const result = await getParentCategoryWithChildren(slug);
  if (!result) return { title: "Category not found" };
  return {
    title: result.parent.name,
    description: result.parent.description ?? `Shop ${result.parent.name} at Spilled Colours.`,
  };
}

/** A parent category: its categories, each opening that category's products. */
export default async function ParentCategoryPage(props: PageProps<"/categories/[slug]">) {
  const { slug } = await props.params;
  const result = await getParentCategoryWithChildren(slug);
  if (!result) notFound();
  const { parent, children } = result;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <nav className="mb-4 text-sm text-ink-soft">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="mx-2">/</span>
        <Link href="/categories" className="hover:text-ink">Categories</Link>
        <span className="mx-2">/</span>
        <span className="text-ink">{parent.name}</span>
      </nav>
      <Eyebrow>Shop by category</Eyebrow>
      <h1 className="mt-2 font-display text-4xl font-medium text-ink sm:text-5xl">{parent.name}</h1>
      {parent.description && <p className="mt-1 text-sm text-ink-soft">{parent.description}</p>}

      {children.length === 0 ? (
        <p className="mt-10 rounded-lg border border-dashed border-border-soft py-16 text-center text-sm text-ink-soft">
          Nothing here yet. Check back soon!
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {children.map((category) => (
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

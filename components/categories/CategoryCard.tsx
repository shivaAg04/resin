import Link from "next/link";
import { ProductImage } from "@/components/products/ProductImage";
import { categoryHref } from "@/lib/categories/href";
import { cn } from "@/lib/utils/format";
import type { Category } from "@/types";

/** Image + name card for a category or parent category. */
export function CategoryCard({
  category,
  sizes,
  className,
}: {
  category: Category;
  sizes: string;
  className?: string;
}) {
  return (
    <Link
      href={categoryHref(category)}
      className={cn(
        "group overflow-hidden rounded-lg bg-white ring-1 ring-ink/[0.06] transition-shadow hover:shadow-lg hover:shadow-ink/10",
        className,
      )}
    >
      <ProductImage
        src={category.image_url ?? undefined}
        alt={category.name}
        sizes={sizes}
        className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105"
      />
      <div className="px-2 py-3 text-center">
        <h3 className="line-clamp-2 font-display text-base font-medium leading-snug text-ink sm:text-lg">{category.name}</h3>
        {category.description && <p className="mt-0.5 line-clamp-1 text-[11px] text-ink-soft">{category.description}</p>}
      </div>
    </Link>
  );
}

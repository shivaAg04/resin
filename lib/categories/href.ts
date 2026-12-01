import type { Category } from "@/types";

/** Where a category card links: a parent opens its categories, a category its products. */
export function categoryHref(category: Pick<Category, "slug" | "is_parent">): string {
  return category.is_parent ? `/categories/${category.slug}` : `/products?category=${category.slug}`;
}

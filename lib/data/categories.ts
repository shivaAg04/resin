import { createClient } from "@/lib/supabase/server";
import { createCachedPublicClient, createPublicClient } from "@/lib/supabase/public";
import { getActiveCategories } from "@/lib/data/products";
import { MOCK_PRODUCTS } from "@/lib/data/mock-products";
import type { Category } from "@/types";

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function getAllCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("*").order("name");

  if (error) {
    console.error("getAllCategories error", error);
    return [];
  }
  return data as Category[];
}

/** Categories enabled for the homepage, in admin-configured display order. */
export async function getHomeCategories(): Promise<Category[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("show_on_home", true)
      .eq("is_active", true)
      .order("home_position", { ascending: true });

    if (error) throw error;
    return data as Category[];
  } catch (error) {
    console.error("Supabase category query failed, using demo data instead:", error);
    const seen = new Map<string, Category>();
    for (const product of MOCK_PRODUCTS) {
      for (const c of product.categories) if (c.show_on_home) seen.set(c.id, c);
    }
    return Array.from(seen.values()).sort((a, b) => a.home_position - b.home_position);
  }
}

/** Active-product count per category id — used to warn when a homepage row would render empty. */
export async function getActiveProductCountsByCategory(): Promise<Record<string, number>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("product_categories")
    .select("category_id, products!inner(is_active)")
    .eq("products.is_active", true);

  if (error) {
    console.error("getActiveProductCountsByCategory error", error);
    return {};
  }

  const counts: Record<string, number> = {};
  for (const row of data as { category_id: string }[]) {
    counts[row.category_id] = (counts[row.category_id] ?? 0) + 1;
  }
  return counts;
}

async function uniqueSlug(supabase: Awaited<ReturnType<typeof createClient>>, base: string, excludeId?: string) {
  let slug = toSlug(base) || "category";
  let suffix = 1;
  while (true) {
    let query = supabase.from("categories").select("id").eq("slug", slug);
    if (excludeId) query = query.neq("id", excludeId);
    const { data } = await query.maybeSingle();
    if (!data) return slug;
    suffix += 1;
    slug = `${toSlug(base) || "category"}-${suffix}`;
  }
}

export async function createCategory(name: string, isParent = false): Promise<{ category?: Category; error?: string }> {
  const trimmed = name.trim();
  if (!trimmed) return { error: "Category name is required." };

  const supabase = await createClient();
  const slug = await uniqueSlug(supabase, trimmed);

  const { data, error } = await supabase
    .from("categories")
    .insert({ name: trimmed, slug, is_parent: isParent })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") return { error: "A category with this name already exists." };
    console.error("createCategory error", error);
    return { error: "Could not create category. Please try again." };
  }
  return { category: data as Category };
}

export async function renameCategory(id: string, name: string): Promise<{ category?: Category; error?: string }> {
  const trimmed = name.trim();
  if (!trimmed) return { error: "Category name is required." };

  const supabase = await createClient();

  // Keep the URL slug (and the /products?category= links it's used in)
  // stable across renames — only assign a new one if this category
  // somehow doesn't have one yet.
  const { data: current } = await supabase.from("categories").select("slug").eq("id", id).maybeSingle();
  const slug = current?.slug || (await uniqueSlug(supabase, trimmed, id));

  const { data, error } = await supabase
    .from("categories")
    .update({ name: trimmed, slug })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") return { error: "A category with this name already exists." };
    console.error("renameCategory error", error);
    return { error: "Could not rename category. Please try again." };
  }
  return { category: data as Category };
}

/** Cover image and one-line description shown on the homepage "Shop by Category" cards. */
export async function updateCategoryDetails(
  id: string,
  details: { imageUrl: string; description: string; parentId?: string | null },
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const update: Record<string, unknown> = {
    image_url: details.imageUrl || null,
    description: details.description.trim() || null,
  };
  if (details.parentId !== undefined) {
    if (details.parentId) {
      // Only a parent category can hold others, and parents don't nest.
      const { data: parent } = await supabase.from("categories").select("id, is_parent").eq("id", details.parentId).maybeSingle();
      const { data: self } = await supabase.from("categories").select("is_parent").eq("id", id).maybeSingle();
      if (!parent?.is_parent || self?.is_parent || details.parentId === id) return { error: "Choose a parent category." };
    }
    update.parent_id = details.parentId || null;
  }
  const { error } = await supabase.from("categories").update(update).eq("id", id);
  if (error) {
    console.error("updateCategoryDetails error", error);
    return { error: "Could not save category details." };
  }
  return {};
}

export async function deleteCategory(id: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) {
    console.error("deleteCategory error", error);
    return { error: "Could not delete category." };
  }
  return {};
}

export async function setCategoryShowOnHome(id: string, showOnHome: boolean): Promise<{ error?: string }> {
  const supabase = await createClient();

  if (showOnHome) {
    // New homepage sections go to the end of the current order.
    const { data: current } = await supabase
      .from("categories")
      .select("home_position")
      .eq("show_on_home", true)
      .order("home_position", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextPosition = (current?.home_position ?? -1) + 1;
    const { error } = await supabase
      .from("categories")
      .update({ show_on_home: true, home_position: nextPosition })
      .eq("id", id);
    if (error) {
      console.error("setCategoryShowOnHome error", error);
      return { error: "Could not update category." };
    }
    return {};
  }

  const { error } = await supabase.from("categories").update({ show_on_home: false }).eq("id", id);
  if (error) {
    console.error("setCategoryShowOnHome error", error);
    return { error: "Could not update category." };
  }
  return {};
}

/** Shows or hides a category from visitors (see migration 0018). */
export async function setCategoryActive(id: string, isActive: boolean): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("categories").update({ is_active: isActive }).eq("id", id);
  if (error) {
    console.error("setCategoryActive error", error);
    return { error: "Could not update category." };
  }
  return {};
}

/** Swaps a homepage category's position with the one immediately before/after it. */
export async function moveCategoryHomePosition(id: string, direction: "up" | "down"): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: homeCategories, error } = await supabase
    .from("categories")
    .select("id, home_position")
    .eq("show_on_home", true)
    .order("home_position", { ascending: true });

  if (error || !homeCategories) {
    console.error("moveCategoryHomePosition error", error);
    return { error: "Could not reorder categories." };
  }

  const index = homeCategories.findIndex((c) => c.id === id);
  const swapIndex = direction === "up" ? index - 1 : index + 1;
  if (index === -1 || swapIndex < 0 || swapIndex >= homeCategories.length) return {};

  // Normalize every row to a distinct, sequential position matching its
  // current order, then swap the pair — guards against rows that share a
  // default position value.
  const updates = homeCategories.map((c, i) => ({
    id: c.id,
    home_position: i === index ? swapIndex : i === swapIndex ? index : i,
  }));

  await Promise.all(
    updates.map((u) => supabase.from("categories").update({ home_position: u.home_position }).eq("id", u.id)),
  );

  return {};
}

/** Sets a category's exact homepage row position weight (lower shows first). */
export async function setCategoryHomePosition(id: string, position: number): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("categories")
    .update({ home_position: Math.round(position) })
    .eq("id", id);
  if (error) {
    console.error("setCategoryHomePosition error", error);
    return { error: "Could not update category order." };
  }
  return {};
}

/** Makes exactly `childIds` the categories under this parent (others are released). */
export async function setParentChildren(parentId: string, childIds: string[]): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: parent } = await supabase.from("categories").select("is_parent").eq("id", parentId).maybeSingle();
  if (!parent?.is_parent) return { error: "Not a parent category." };

  const release = await supabase.from("categories").update({ parent_id: null }).eq("parent_id", parentId);
  if (release.error) {
    console.error("setParentChildren release error", release.error);
    return { error: "Could not save. Please try again." };
  }
  if (childIds.length > 0) {
    const assign = await supabase
      .from("categories")
      .update({ parent_id: parentId })
      .in("id", childIds)
      .eq("is_parent", false);
    if (assign.error) {
      console.error("setParentChildren assign error", assign.error);
      return { error: "Could not save. Please try again." };
    }
  }
  return {};
}

// ------------------------------------------------------------
// Homepage "Shop by Category" list (admin-controlled)
// ------------------------------------------------------------

export async function setCategoryInShopGrid(id: string, inGrid: boolean): Promise<{ error?: string }> {
  const supabase = await createClient();
  let update: Record<string, unknown> = { in_shop_grid: false };
  if (inGrid) {
    const { data: last } = await supabase
      .from("categories")
      .select("shop_grid_position")
      .eq("in_shop_grid", true)
      .order("shop_grid_position", { ascending: false })
      .limit(1)
      .maybeSingle();
    update = { in_shop_grid: true, shop_grid_position: (last?.shop_grid_position ?? -1) + 1 };
  }
  const { error } = await supabase.from("categories").update(update).eq("id", id);
  if (error) {
    console.error("setCategoryInShopGrid error", error);
    return { error: "Could not update Shop by Category." };
  }
  return {};
}

/** Swaps an item with its neighbour in the "Shop by Category" order. */
export async function moveShopGridPosition(id: string, direction: "up" | "down"): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id, shop_grid_position")
    .eq("in_shop_grid", true)
    .order("shop_grid_position", { ascending: true })
    .order("name", { ascending: true });
  const list = (data ?? []) as { id: string; shop_grid_position: number }[];
  const index = list.findIndex((c) => c.id === id);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= list.length) return {};

  // Renumber everything 0..n so ties from older data can't block a move.
  const order = list.map((c) => c.id);
  [order[index], order[swapWith]] = [order[swapWith], order[index]];
  const results = await Promise.all(
    order.map((categoryId, position) =>
      supabase.from("categories").update({ shop_grid_position: position }).eq("id", categoryId),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) {
    console.error("moveShopGridPosition error", failed.error);
    return { error: "Could not reorder." };
  }
  return {};
}

// ------------------------------------------------------------
// Public: Shop by Category, /categories and /categories/[slug]
// ------------------------------------------------------------

async function getActiveCategoryRows(): Promise<Category[]> {
  const supabase = createCachedPublicClient();
  const { data, error } = await supabase.from("categories").select("*").eq("is_active", true).order("name");
  if (error) throw error;
  return data as Category[];
}

/** The homepage "Shop by Category" cards, in the admin's order. */
export async function getShopGridItems(): Promise<Category[]> {
  try {
    const supabase = createCachedPublicClient();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .eq("in_shop_grid", true)
      .order("shop_grid_position", { ascending: true })
      .order("name", { ascending: true });
    if (error) throw error;
    return data as Category[];
  } catch (error) {
    console.error("getShopGridItems error", error);
    return [];
  }
}

/**
 * Everything for the /categories page: parent categories that hold at least
 * one category with products, then the categories that don't sit under an
 * (active) parent. Categories without active products are left out so no
 * card leads to an empty page.
 */
export async function getCategoryDirectory(): Promise<Category[]> {
  try {
    const [all, withProducts] = await Promise.all([getActiveCategoryRows(), getActiveCategories()]);
    const parentIds = new Set(all.filter((c) => c.is_parent).map((c) => c.id));
    const parentsInUse = new Set(withProducts.map((c) => c.parent_id).filter((id): id is string => Boolean(id && parentIds.has(id))));
    const parents = all.filter((c) => c.is_parent && parentsInUse.has(c.id));
    const loose = withProducts.filter((c) => !c.is_parent && !(c.parent_id && parentIds.has(c.parent_id)));
    return [...parents, ...loose];
  } catch (error) {
    console.error("getCategoryDirectory error", error);
    return [];
  }
}

/** A parent category and its categories that have products (null if not an active parent). */
export async function getParentCategoryWithChildren(
  slug: string,
): Promise<{ parent: Category; children: Category[] } | null> {
  try {
    const [all, withProducts] = await Promise.all([getActiveCategoryRows(), getActiveCategories()]);
    const parent = all.find((c) => c.slug === slug && c.is_parent);
    if (!parent) return null;
    return { parent, children: withProducts.filter((c) => c.parent_id === parent.id) };
  } catch (error) {
    console.error("getParentCategoryWithChildren error", error);
    return null;
  }
}

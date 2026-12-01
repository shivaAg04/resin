import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { CategoryRow } from "@/components/admin/CategoryRow";
import { ShopGridPanel } from "@/components/admin/ShopGridPanel";
import { AdminSearchBar } from "@/components/admin/AdminSearchBar";
import { getActiveProductCountsByCategory, getAllCategories } from "@/lib/data/categories";
import { createCategoryAction } from "./actions";

export const metadata: Metadata = { title: "Categories" };

export default async function AdminCategoriesPage(props: PageProps<"/admin/categories">) {
  const searchParams = await props.searchParams;
  const search = typeof searchParams.search === "string" ? searchParams.search.trim().toLowerCase() : "";

  const [allCategories, productCounts] = await Promise.all([
    getAllCategories(),
    getActiveProductCountsByCategory(),
  ]);
  const categories = search
    ? allCategories.filter(
        (c) => c.name.toLowerCase().includes(search) || c.code.toLowerCase().includes(search),
      )
    : allCategories;

  // Computed from the full list, not the search-filtered one, so the
  // up/down arrows' disabled state stays correct while searching.
  const parents = allCategories.filter((c) => c.is_parent);
  const childCounts: Record<string, number> = {};
  for (const c of allCategories) if (c.parent_id) childCounts[c.parent_id] = (childCounts[c.parent_id] ?? 0) + 1;

  // Without a search, group the list: each parent followed by its categories,
  // then the categories that don't sit under a parent.
  const parentIds = new Set(parents.map((p) => p.id));
  const listed: { category: (typeof allCategories)[number]; nested: boolean }[] = search
    ? categories.map((category) => ({ category, nested: false }))
    : [
        ...parents.flatMap((parent) => [
          { category: parent, nested: false },
          ...allCategories.filter((c) => c.parent_id === parent.id).map((category) => ({ category, nested: true })),
        ]),
        ...allCategories
          .filter((c) => !c.is_parent && !(c.parent_id && parentIds.has(c.parent_id)))
          .map((category) => ({ category, nested: false })),
      ];

  const homeOrder = allCategories
    .filter((c) => c.show_on_home)
    .sort((a, b) => a.home_position - b.home_position)
    .map((c) => c.id);

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="font-display text-2xl font-semibold text-ink">Categories</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Create categories here, then tag products with them from the product form. Renaming a
        category updates it everywhere it&apos;s tagged. Turn on &quot;Show on Home&quot; to give a
        category its own row on the homepage — use the arrows to set the order those rows appear
        in.
      </p>

      <form action={createCategoryAction} className="mt-6 flex items-center gap-2">
        <Input name="name" placeholder="New category, e.g. Rodcuts" required className="flex-1" />
        <Button type="submit" size="sm">
          <Plus className="h-4 w-4" /> Add
        </Button>
      </form>
      <form action={createCategoryAction} className="mt-2 flex items-center gap-2">
        <input type="hidden" name="isParent" value="true" />
        <Input name="name" placeholder="New parent category, e.g. Pooja Collection" required className="flex-1" />
        <Button type="submit" size="sm" variant="outline">
          <Plus className="h-4 w-4" /> Add parent
        </Button>
      </form>
      <p className="mt-1 text-xs text-ink-soft">
        A parent groups categories: after adding it, press <strong>Add categories</strong> on its row and
        tick the ones that go inside. Give it a photo from its image button.
      </p>

      <ShopGridPanel categories={allCategories} />

      <div className="mt-4">
        <AdminSearchBar action="/admin/categories" defaultValue={search} placeholder="Search by name or code..." />
      </div>

      <div className="mt-6 flex flex-col gap-2">
        {categories.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border-soft py-10 text-center text-sm text-ink-soft">
            {search ? `No categories match "${search}".` : "No categories yet. Add your first one above."}
          </p>
        ) : (
          listed.map(({ category, nested }) => {
            const homeIndex = homeOrder.indexOf(category.id);
            return (
              <div key={category.id} className={nested ? "ml-6 border-l-2 border-lilac pl-2" : undefined}>
                <CategoryRow
                  category={category}
                  productCount={productCounts[category.id] ?? 0}
                  isFirstOnHome={homeIndex <= 0}
                  isLastOnHome={homeIndex === -1 || homeIndex === homeOrder.length - 1}
                  parents={parents}
                  childCount={childCounts[category.id] ?? 0}
                  allCategories={allCategories}
                />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

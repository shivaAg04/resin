import { ChevronDown, ChevronUp, Plus, X } from "lucide-react";
import { moveShopGridAction, toggleShopGridAction } from "@/app/admin/(protected)/categories/actions";
import type { Category } from "@/types";

/** Admin control for which cards the homepage "Shop by Category" shows, and in what order. */
export function ShopGridPanel({ categories }: { categories: Category[] }) {
  const inGrid = categories
    .filter((c) => c.in_shop_grid)
    .sort((a, b) => a.shop_grid_position - b.shop_grid_position || a.name.localeCompare(b.name));
  const addable = categories.filter((c) => !c.in_shop_grid && c.is_active);

  return (
    <section className="mt-6 rounded-2xl border border-border-soft/70 bg-white p-4">
      <h2 className="font-medium text-ink">Homepage · Shop by Category</h2>
      <p className="mt-0.5 text-xs text-ink-soft">
        The cards shown on the homepage, in this order. A parent card opens its categories; a
        category card opens its products. &quot;View All&quot; on the homepage lists everything.
      </p>

      <ol className="mt-3 flex flex-col gap-1">
        {inGrid.length === 0 && <li className="text-sm text-ink-soft">Nothing yet — the section is hidden.</li>}
        {inGrid.map((c, i) => (
          <li key={c.id} className="flex items-center gap-2 rounded-lg border border-border-soft/60 px-2 py-1.5">
            <span className="w-5 text-right text-xs tabular-nums text-ink-soft">{i + 1}</span>
            <span className="flex-1 truncate text-sm text-ink">
              {c.name}
              {c.is_parent && <span className="ml-1.5 text-xs text-amber-dark">(parent)</span>}
              {!c.is_active && <span className="ml-1.5 text-xs text-ink-soft">(inactive, hidden)</span>}
            </span>
            {(["up", "down"] as const).map((direction) => (
              <form key={direction} action={moveShopGridAction}>
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="direction" value={direction} />
                <button
                  type="submit"
                  disabled={direction === "up" ? i === 0 : i === inGrid.length - 1}
                  aria-label={`Move ${c.name} ${direction}`}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-ink-soft hover:bg-ink/5 hover:text-ink disabled:opacity-20"
                >
                  {direction === "up" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
              </form>
            ))}
            <form action={toggleShopGridAction}>
              <input type="hidden" name="id" value={c.id} />
              <input type="hidden" name="next" value="false" />
              <button
                type="submit"
                aria-label={`Remove ${c.name} from Shop by Category`}
                className="flex h-7 w-7 items-center justify-center rounded-full text-red-600 hover:bg-red-50"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </li>
        ))}
      </ol>

      {addable.length > 0 && (
        <form action={toggleShopGridAction} className="mt-3 flex items-center gap-2">
          <input type="hidden" name="next" value="true" />
          <select
            name="id"
            required
            defaultValue=""
            className="h-10 flex-1 rounded-xl border border-border-soft bg-white px-3 text-sm text-ink focus:border-ink focus:outline-none"
          >
            <option value="" disabled>
              Add a card…
            </option>
            {addable.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.is_parent ? " (parent)" : ""}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="flex h-10 items-center gap-1 rounded-full bg-ink px-4 text-sm font-medium text-cream"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </form>
      )}
    </section>
  );
}

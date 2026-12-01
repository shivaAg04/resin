"use client";

import { useState } from "react";
import Image from "next/image";
import { AlertTriangle, Check, ChevronDown, ChevronUp, ImageIcon, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { FieldWrapper, Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { SortWeightInput } from "@/components/admin/SortWeightInput";
import {
  deleteCategoryAction,
  moveCategoryHomeAction,
  renameCategoryAction,
  setCategoryHomePositionAction,
  setParentChildrenAction,
  toggleCategoryActiveAction,
  toggleCategoryShowOnHomeAction,
  updateCategoryDetailsAction,
} from "@/app/admin/(protected)/categories/actions";
import type { Category } from "@/types";

export function CategoryRow({
  category,
  productCount,
  isFirstOnHome,
  isLastOnHome,
  parents = [],
  childCount = 0,
  allCategories = [],
}: {
  category: Category;
  productCount: number;
  isFirstOnHome: boolean;
  isLastOnHome: boolean;
  /** Parent categories this one can be placed under. */
  parents?: Category[];
  /** For a parent: how many categories sit under it. */
  childCount?: number;
  /** Every category, so a parent can pick its categories. */
  allCategories?: Category[];
}) {
  const pickable = allCategories.filter((c) => !c.is_parent);
  const [childrenOpen, setChildrenOpen] = useState(false);
  const [childIds, setChildIds] = useState<string[]>(() =>
    pickable.filter((c) => c.parent_id === category.id).map((c) => c.id),
  );
  const [savingChildren, setSavingChildren] = useState(false);
  const [childrenError, setChildrenError] = useState<string | null>(null);

  async function handleSaveChildren() {
    setSavingChildren(true);
    setChildrenError(null);
    const result = await setParentChildrenAction(category.id, childIds);
    setSavingChildren(false);
    if (result.error) setChildrenError(result.error);
    else setChildrenOpen(false);
  }
  const emptyOnHome = !category.is_parent && category.show_on_home && productCount === 0;
  const [parentId, setParentId] = useState(category.parent_id ?? "");
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [saving, setSaving] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState(category.image_url ?? "");
  const [description, setDescription] = useState(category.description ?? "");
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  async function handleSaveDetails() {
    setSavingDetails(true);
    setDetailsError(null);
    const result = await updateCategoryDetailsAction(category.id, {
      imageUrl,
      description,
      ...(category.is_parent ? {} : { parentId: parentId || null }),
    });
    setSavingDetails(false);
    if (result.error) setDetailsError(result.error);
    else setDetailsOpen(false);
  }

  async function handleSave() {
    if (!name.trim() || name.trim() === category.name) {
      setEditing(false);
      setName(category.name);
      return;
    }
    setSaving(true);
    const formData = new FormData();
    formData.set("id", category.id);
    formData.set("name", name.trim());
    await renameCategoryAction(formData);
    setSaving(false);
    setEditing(false);
  }

  if (editing) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-border-soft/70 bg-white p-3">
        <Input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSave();
            if (e.key === "Escape") {
              setEditing(false);
              setName(category.name);
            }
          }}
          className="flex-1"
        />
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex h-9 w-9 items-center justify-center rounded-full text-green-700 hover:bg-green-50"
          aria-label="Save"
        >
          <Check className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setEditing(false);
            setName(category.name);
          }}
          className="flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-ink/5"
          aria-label="Cancel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border-soft/70 bg-white">
      <div className="flex items-center justify-between gap-2 p-3">
        <div className="flex items-center gap-2">
          {category.show_on_home && (
            <div className="flex items-center gap-1">
              <SortWeightInput id={category.id} value={category.home_position} action={setCategoryHomePositionAction} />
              <div className="flex flex-col gap-0.5">
                <form action={moveCategoryHomeAction}>
                  <input type="hidden" name="id" value={category.id} />
                  <input type="hidden" name="direction" value="up" />
                  <button
                    type="submit"
                    disabled={isFirstOnHome}
                    className="flex h-6 w-6 items-center justify-center text-ink-soft hover:text-ink disabled:opacity-20"
                    aria-label={`Move ${category.name} up on home`}
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                </form>
                <form action={moveCategoryHomeAction}>
                  <input type="hidden" name="id" value={category.id} />
                  <input type="hidden" name="direction" value="down" />
                  <button
                    type="submit"
                    disabled={isLastOnHome}
                    className="flex h-6 w-6 items-center justify-center text-ink-soft hover:text-ink disabled:opacity-20"
                    aria-label={`Move ${category.name} down on home`}
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            </div>
          )}
          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-amber-light/40">
            {category.image_url ? (
              <Image src={category.image_url} alt="" fill sizes="36px" className="object-cover" />
            ) : (
              <ImageIcon className="m-2.5 h-4 w-4 text-ink-soft/50" />
            )}
          </div>
          <span className="font-mono text-xs text-ink-soft/70">{category.code}</span>
          <span className="font-medium text-ink">{category.name}</span>
          {category.is_parent && (
            <span className="rounded-full bg-lilac px-2 py-0.5 text-xs font-medium text-amber-dark">
              Parent · {childCount} {childCount === 1 ? "category" : "categories"}
            </span>
          )}
          {!category.is_active && (
            <span
              title="Hidden from the website. Its products still show under All Products and their other categories."
              className="rounded-full border border-ink/10 bg-ink/5 px-2 py-0.5 text-xs font-medium text-ink-soft"
            >
              Inactive
            </span>
          )}
          {emptyOnHome && (
            <span
              title="This category has no active products yet, so its homepage row won't show up until you tag one."
              className="flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700"
            >
              <AlertTriangle className="h-3 w-3" /> No products yet
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {category.is_parent && (
            <button
              type="button"
              onClick={() => setChildrenOpen((open) => !open)}
              aria-expanded={childrenOpen}
              className="flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-xs font-medium text-cream"
            >
              <Plus className="h-3.5 w-3.5" /> Add categories
            </button>
          )}
          <form action={toggleCategoryActiveAction}>
            <input type="hidden" name="id" value={category.id} />
            <input type="hidden" name="nextActive" value={String(!category.is_active)} />
            <button
              type="submit"
              className="rounded-full border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink-soft transition-colors hover:bg-ink/5"
            >
              {category.is_active ? "Deactivate" : "Activate"}
            </button>
          </form>
          {!category.is_parent && (
          <form action={toggleCategoryShowOnHomeAction}>
            <input type="hidden" name="id" value={category.id} />
            <input type="hidden" name="nextShowOnHome" value={String(!category.show_on_home)} />
            <button
              type="submit"
              className={
                category.show_on_home
                  ? "rounded-full border border-ink bg-ink px-3 py-1.5 text-xs font-medium text-cream"
                  : "rounded-full border border-border-soft px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-ink/30"
              }
            >
              {category.show_on_home ? "On Home" : "Show on Home"}
            </button>
          </form>
          )}
          <button
            type="button"
            onClick={() => setDetailsOpen((open) => !open)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink"
            aria-label={`Edit image and description for ${category.name}`}
            aria-expanded={detailsOpen}
          >
            <ImageIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink"
            aria-label={`Rename ${category.name}`}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <form
            action={deleteCategoryAction}
            onSubmit={(e) => {
              if (!confirm(`Delete category "${category.name}"? Products keep their other tags.`)) {
                e.preventDefault();
              }
            }}
          >
            <input type="hidden" name="id" value={category.id} />
            <button
              type="submit"
              className="flex h-9 w-9 items-center justify-center rounded-full text-red-600 transition-colors hover:bg-red-50"
              aria-label={`Delete ${category.name}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      {childrenOpen && (
        <div className="flex flex-col gap-3 border-t border-border-soft/70 p-3">
          <p className="text-sm font-medium text-ink">Tick the categories that go under {category.name}</p>
          <div className="grid max-h-72 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
            {pickable.map((c) => {
              const otherParent = c.parent_id && c.parent_id !== category.id ? parents.find((p) => p.id === c.parent_id) : undefined;
              const checked = childIds.includes(c.id);
              return (
                <label key={c.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-ink hover:bg-ink/5">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => setChildIds((ids) => (checked ? ids.filter((id) => id !== c.id) : [...ids, c.id]))}
                    className="h-4 w-4 accent-ink"
                  />
                  <span className="truncate">{c.name}</span>
                  {otherParent && !checked && <span className="shrink-0 text-xs text-ink-soft">(in {otherParent.name})</span>}
                  {!c.is_active && <span className="shrink-0 text-xs text-ink-soft">(inactive)</span>}
                </label>
              );
            })}
          </div>
          {childrenError && <p className="text-xs text-red-600">{childrenError}</p>}
          <Button type="button" size="sm" onClick={handleSaveChildren} disabled={savingChildren} className="self-start">
            {savingChildren && <Loader2 className="h-4 w-4 animate-spin" />}
            Save ({childIds.length} selected)
          </Button>
        </div>
      )}

      {detailsOpen && (
        <div className="flex flex-col gap-3 border-t border-border-soft/70 p-3">
          <FieldWrapper label="Cover image" htmlFor={`category-image-${category.id}`} optional>
            <ImageUploader
              images={imageUrl ? [imageUrl] : []}
              onChange={(imgs) => setImageUrl(imgs[imgs.length - 1] ?? "")}
            />
          </FieldWrapper>
          {!category.is_parent && (
            <FieldWrapper label="Parent category" htmlFor={`category-parent-${category.id}`} optional>
              <select
                id={`category-parent-${category.id}`}
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="h-11 w-full rounded-xl border border-border-soft bg-white px-3 text-sm text-ink focus:border-ink focus:outline-none"
              >
                <option value="">None — shows on its own</option>
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              {parents.length === 0 && (
                <p className="mt-1 text-xs text-ink-soft">Create a parent category first (form at the top).</p>
              )}
            </FieldWrapper>
          )}
          <FieldWrapper label="Short description" htmlFor={`category-description-${category.id}`} optional>
            <Input
              id={`category-description-${category.id}`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Birthdays, weddings, milestones"
              maxLength={80}
            />
          </FieldWrapper>
          {detailsError && <p className="text-xs text-red-600">{detailsError}</p>}
          <Button type="button" size="sm" onClick={handleSaveDetails} disabled={savingDetails} className="self-start">
            {savingDetails && <Loader2 className="h-4 w-4 animate-spin" />}
            Save details
          </Button>
        </div>
      )}
    </div>
  );
}

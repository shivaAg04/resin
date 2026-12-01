"use server";

import { revalidatePath } from "next/cache";
import { revalidateCatalog } from "@/lib/cache/catalog";
import {
  createCategory,
  deleteCategory,
  moveCategoryHomePosition,
  moveShopGridPosition,
  renameCategory,
  setCategoryActive,
  setCategoryHomePosition,
  setCategoryInShopGrid,
  setParentChildren,
  setCategoryShowOnHome,
  updateCategoryDetails,
} from "@/lib/data/categories";

function revalidateCategoryPages() {
  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
  revalidatePath("/products");
  // Product pages link to their categories, so an inactive one must drop off them too.
  revalidatePath("/products/[slug]", "page");
  revalidatePath("/categories");
  revalidatePath("/categories/[slug]", "page");
  revalidateCatalog();
  revalidatePath("/");
}

export async function createCategoryAction(formData: FormData): Promise<void> {
  const name = String(formData.get("name") ?? "");
  await createCategory(name, formData.get("isParent") === "true");
  revalidateCategoryPages();
}

export async function toggleShopGridAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id"));
  const next = formData.get("next") === "true";
  await setCategoryInShopGrid(id, next);
  revalidateCategoryPages();
}

export async function moveShopGridAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id"));
  const direction = formData.get("direction") === "up" ? "up" : "down";
  await moveShopGridPosition(id, direction);
  revalidateCategoryPages();
}

export async function renameCategoryAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id"));
  const name = String(formData.get("name") ?? "");
  await renameCategory(id, name);
  revalidateCategoryPages();
}

export async function updateCategoryDetailsAction(
  id: string,
  details: { imageUrl: string; description: string; parentId?: string | null },
): Promise<{ error?: string }> {
  const result = await updateCategoryDetails(id, details);
  revalidateCategoryPages();
  return result;
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id"));
  await deleteCategory(id);
  revalidateCategoryPages();
}

export async function toggleCategoryActiveAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id"));
  const nextActive = formData.get("nextActive") === "true";
  await setCategoryActive(id, nextActive);
  revalidateCategoryPages();
}

export async function toggleCategoryShowOnHomeAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id"));
  const nextShowOnHome = formData.get("nextShowOnHome") === "true";
  await setCategoryShowOnHome(id, nextShowOnHome);
  revalidateCategoryPages();
}

export async function moveCategoryHomeAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id"));
  const direction = formData.get("direction") === "up" ? "up" : "down";
  await moveCategoryHomePosition(id, direction);
  revalidateCategoryPages();
}

export async function setCategoryHomePositionAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id"));
  const value = Number(formData.get("value"));
  if (!Number.isFinite(value)) return;
  await setCategoryHomePosition(id, value);
  revalidateCategoryPages();
}

export async function setParentChildrenAction(parentId: string, childIds: string[]): Promise<{ error?: string }> {
  const result = await setParentChildren(parentId, childIds);
  revalidateCategoryPages();
  return result;
}

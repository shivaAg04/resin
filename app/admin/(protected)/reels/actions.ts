"use server";

import { revalidatePath } from "next/cache";
import {
  createReel,
  deleteReel,
  moveReelSortOrder,
  setReelActive,
  setReelSortOrder,
  setReelVideo,
} from "@/lib/data/reels";

function revalidateReelPages() {
  revalidatePath("/admin/reels");
  revalidatePath("/");
}

export async function createReelAction(input: {
  url?: string;
  caption?: string;
  videoUrl?: string;
  posterUrl?: string;
}): Promise<{ error?: string }> {
  const result = await createReel(input);
  revalidateReelPages();
  return { error: result.error };
}

export async function setReelVideoAction(id: string, videoUrl: string, posterUrl: string | null): Promise<{ error?: string }> {
  const result = await setReelVideo(id, videoUrl, posterUrl);
  revalidateReelPages();
  return result;
}

export async function deleteReelAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id"));
  await deleteReel(id);
  revalidateReelPages();
}

export async function toggleReelActiveAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id"));
  const nextActive = formData.get("nextActive") === "true";
  await setReelActive(id, nextActive);
  revalidateReelPages();
}

export async function moveReelSortOrderAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id"));
  const direction = formData.get("direction") === "up" ? "up" : "down";
  await moveReelSortOrder(id, direction);
  revalidateReelPages();
}

export async function setReelSortOrderAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id"));
  const value = Number(formData.get("value"));
  if (!Number.isFinite(value)) return;
  await setReelSortOrder(id, value);
  revalidateReelPages();
}

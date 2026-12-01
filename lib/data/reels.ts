import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { normalizeReelUrl } from "@/lib/utils/instagram";
import { r2FolderUrlPrefix } from "@/lib/r2/server";
import type { Reel } from "@/types";

export async function getActiveReels(): Promise<Reel[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("reels")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error) throw error;
    return data as Reel[];
  } catch (error) {
    console.error("getActiveReels error", error);
    return [];
  }
}

export async function getAllReelsAdmin(): Promise<Reel[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reels")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("getAllReelsAdmin error", error);
    return [];
  }
  return data as Reel[];
}

/** Only URLs from our own reel uploads are accepted for video/poster. */
function isOwnReelUpload(url: string | null | undefined): boolean {
  return !url || url.startsWith(r2FolderUrlPrefix("reels"));
}

export async function createReel(input: {
  url?: string;
  caption?: string;
  videoUrl?: string;
  posterUrl?: string;
}): Promise<{ reel?: Reel; error?: string }> {
  const rawUrl = input.url?.trim() ?? "";
  const normalized = rawUrl ? normalizeReelUrl(rawUrl) : null;
  if (rawUrl && !normalized) return { error: "That doesn't look like an Instagram Reel/post link." };
  if (!normalized && !input.videoUrl) return { error: "Upload a video or paste an Instagram link." };
  if (!isOwnReelUpload(input.videoUrl) || !isOwnReelUpload(input.posterUrl)) return { error: "Invalid video upload." };

  const supabase = await createClient();
  const { data: existing } = await supabase.from("reels").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();

  const { data, error } = await supabase
    .from("reels")
    .insert({
      url: normalized,
      caption: input.caption?.trim() || null,
      video_url: input.videoUrl || null,
      poster_url: input.posterUrl || null,
      sort_order: (existing?.sort_order ?? -1) + 1,
    })
    .select("*")
    .single();

  if (error) {
    console.error("createReel error", error);
    return { error: "Could not add this reel. Please try again." };
  }
  return { reel: data as Reel };
}

/** Attaches (or replaces) the uploaded video for an existing reel. */
export async function setReelVideo(id: string, videoUrl: string, posterUrl: string | null): Promise<{ error?: string }> {
  if (!videoUrl || !isOwnReelUpload(videoUrl) || !isOwnReelUpload(posterUrl)) return { error: "Invalid video upload." };
  const supabase = await createClient();
  const { error } = await supabase.from("reels").update({ video_url: videoUrl, poster_url: posterUrl }).eq("id", id);
  if (error) {
    console.error("setReelVideo error", error);
    return { error: "Could not save the video. Please try again." };
  }
  return {};
}

export async function deleteReel(id: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("reels").delete().eq("id", id);
  if (error) {
    console.error("deleteReel error", error);
    return { error: "Could not delete this reel." };
  }
  return {};
}

export async function setReelActive(id: string, isActive: boolean): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("reels").update({ is_active: isActive }).eq("id", id);
  if (error) {
    console.error("setReelActive error", error);
    return { error: "Could not update reel." };
  }
  return {};
}

/** Swaps a reel's display order with the one immediately before/after it. */
export async function moveReelSortOrder(id: string, direction: "up" | "down"): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: ordered, error } = await supabase
    .from("reels")
    .select("id, sort_order")
    .order("sort_order", { ascending: true });

  if (error || !ordered) {
    console.error("moveReelSortOrder error", error);
    return { error: "Could not reorder reels." };
  }

  const index = ordered.findIndex((r) => r.id === id);
  const swapIndex = direction === "up" ? index - 1 : index + 1;
  if (index === -1 || swapIndex < 0 || swapIndex >= ordered.length) return {};

  const updates = ordered.map((r, i) => ({
    id: r.id,
    sort_order: i === index ? swapIndex : i === swapIndex ? index : i,
  }));

  await Promise.all(updates.map((u) => supabase.from("reels").update({ sort_order: u.sort_order }).eq("id", u.id)));
  return {};
}

export async function setReelSortOrder(id: string, sortOrder: number): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("reels").update({ sort_order: Math.round(sortOrder) }).eq("id", id);
  if (error) {
    console.error("setReelSortOrder error", error);
    return { error: "Could not update sort order." };
  }
  return {};
}

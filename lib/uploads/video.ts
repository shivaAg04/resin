"use client";

import { uploadImage } from "@/lib/uploads/compress";

/**
 * Grabs a frame from the start of the video (in the browser, no upload yet)
 * to use as its cover image. Returns null if the browser can't decode the
 * file (e.g. some .mov files outside Safari) — the reel still works, just
 * without a cover until it plays.
 */
async function capturePoster(file: File): Promise<File | null> {
  const src = URL.createObjectURL(file);
  try {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = src;
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error("decode"));
    });
    video.currentTime = Math.min(0.5, (video.duration || 1) / 2);
    await new Promise<void>((resolve) => (video.onseeked = () => resolve()));

    const scale = Math.min(1, 900 / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    return blob ? new File([blob], "poster.jpg", { type: "image/jpeg" }) : null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(src);
  }
}

/** Uploads a reel video straight to R2 (signed URL) plus a cover frame. */
export async function uploadReelVideo(
  file: File,
): Promise<{ videoUrl?: string; posterUrl?: string | null; error?: string }> {
  const res = await fetch("/api/uploads/video", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ contentType: file.type, size: file.size }),
  });
  const data = (await res.json().catch(() => ({}))) as { uploadUrl?: string; publicUrl?: string; error?: string };
  if (!res.ok || !data.uploadUrl || !data.publicUrl) return { error: data.error ?? "Could not start the upload." };

  try {
    const put = await fetch(data.uploadUrl, {
      method: "PUT",
      body: file,
      headers: { "content-type": file.type, "cache-control": "public, max-age=31536000, immutable" },
    });
    if (!put.ok) return { error: `Video upload failed (${put.status}). Please try again.` };
  } catch {
    // A network-level failure here is almost always the bucket's CORS rule missing.
    return { error: "Video upload was blocked. Check the R2 bucket's CORS settings, then try again." };
  }

  const posterFile = await capturePoster(file);
  const poster = posterFile ? await uploadImage("reels", posterFile) : null;
  return { videoUrl: data.publicUrl, posterUrl: poster?.url ?? null };
}

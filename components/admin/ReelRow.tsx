"use client";

import { useRef, useState } from "react";
import { ChevronDown, ChevronUp, Film, Loader2, Trash2 } from "lucide-react";
import { SortWeightInput } from "@/components/admin/SortWeightInput";
import {
  deleteReelAction,
  moveReelSortOrderAction,
  setReelSortOrderAction,
  setReelVideoAction,
  toggleReelActiveAction,
} from "@/app/admin/(protected)/reels/actions";
import { uploadReelVideo } from "@/lib/uploads/video";
import type { Reel } from "@/types";

export function ReelRow({
  reel,
  isFirst,
  isLast,
}: {
  reel: Reel;
  isFirst: boolean;
  isLast: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleVideo(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    const upload = await uploadReelVideo(file);
    const result = upload.videoUrl
      ? await setReelVideoAction(reel.id, upload.videoUrl, upload.posterUrl ?? null)
      : { error: upload.error };
    if (result.error) setError(result.error);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="rounded-xl border border-border-soft/70 bg-white p-3">
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <SortWeightInput id={reel.id} value={reel.sort_order} action={setReelSortOrderAction} />
        <div className="flex flex-col gap-0.5">
          <form action={moveReelSortOrderAction}>
            <input type="hidden" name="id" value={reel.id} />
            <input type="hidden" name="direction" value="up" />
            <button
              type="submit"
              disabled={isFirst}
              className="flex h-6 w-6 items-center justify-center text-ink-soft hover:text-ink disabled:opacity-20"
              aria-label="Move up"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
          </form>
          <form action={moveReelSortOrderAction}>
            <input type="hidden" name="id" value={reel.id} />
            <input type="hidden" name="direction" value="down" />
            <button
              type="submit"
              disabled={isLast}
              className="flex h-6 w-6 items-center justify-center text-ink-soft hover:text-ink disabled:opacity-20"
              aria-label="Move down"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
        <div className="relative h-14 w-8 shrink-0 overflow-hidden rounded-md bg-ink/5">
          {reel.poster_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={reel.poster_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <Film className="m-auto mt-4 h-4 w-4 text-ink-soft/50" />
          )}
        </div>
        <div className="min-w-0">
          {reel.url ? (
            <a
              href={reel.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block truncate text-sm font-medium text-amber-dark hover:underline"
            >
              {reel.url}
            </a>
          ) : (
            <p className="text-sm font-medium text-ink">Uploaded video</p>
          )}
          {reel.caption && <p className="truncate text-xs text-ink-soft">{reel.caption}</p>}
          <p className={reel.video_url ? "text-xs text-green-700" : "text-xs text-amber-dark"}>
            {reel.video_url ? "Video uploaded — plays on the homepage" : "No video yet — shows the Instagram embed"}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <input ref={fileRef} type="file" accept="video/mp4,video/quicktime,video/webm" onChange={handleVideo} className="hidden" />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-1 rounded-full border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink-soft transition-colors hover:bg-ink/5 disabled:opacity-50"
        >
          {uploading && <Loader2 className="h-3 w-3 animate-spin" />}
          {uploading ? "Uploading…" : reel.video_url ? "Replace video" : "Upload video"}
        </button>
        <form action={toggleReelActiveAction}>
          <input type="hidden" name="id" value={reel.id} />
          <input type="hidden" name="nextActive" value={String(!reel.is_active)} />
          <button
            type="submit"
            className={
              reel.is_active
                ? "rounded-full border border-ink bg-ink px-3 py-1.5 text-xs font-medium text-cream"
                : "rounded-full border border-border-soft px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-ink/30"
            }
          >
            {reel.is_active ? "Active" : "Hidden"}
          </button>
        </form>
        <form
          action={deleteReelAction}
          onSubmit={(e) => {
            if (!confirm("Remove this reel from the homepage?")) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={reel.id} />
          <button
            type="submit"
            className="flex h-9 w-9 items-center justify-center rounded-full text-red-600 transition-colors hover:bg-red-50"
            aria-label="Delete reel"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}

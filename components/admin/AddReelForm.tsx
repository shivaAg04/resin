"use client";

import { useRef, useState, type FormEvent } from "react";
import { AlertCircle, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { createReelAction } from "@/app/admin/(protected)/reels/actions";
import { uploadReelVideo } from "@/lib/uploads/video";

export function AddReelForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = new FormData(event.currentTarget);
    const file = form.get("video");
    const url = String(form.get("url") ?? "").trim();
    const caption = String(form.get("caption") ?? "");
    const hasVideo = file instanceof File && file.size > 0;
    if (!hasVideo && !url) return setError("Choose a video file (or paste an Instagram link).");

    let videoUrl: string | undefined;
    let posterUrl: string | undefined;
    if (hasVideo) {
      setStatus("Uploading video… keep this page open.");
      const upload = await uploadReelVideo(file);
      if (upload.error || !upload.videoUrl) {
        setStatus(null);
        return setError(upload.error ?? "Video upload failed.");
      }
      videoUrl = upload.videoUrl;
      posterUrl = upload.posterUrl ?? undefined;
    }

    setStatus("Saving…");
    const result = await createReelAction({ url, caption, videoUrl, posterUrl });
    setStatus(null);
    if (result?.error) setError(result.error);
    else formRef.current?.reset();
  }

  const busy = status !== null;

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-2xl border border-border-soft/70 bg-white p-4">
      <label className="flex flex-col gap-1 text-sm font-medium text-ink">
        Reel video (MP4)
        <input
          name="video"
          type="file"
          accept="video/mp4,video/quicktime,video/webm"
          className="text-sm font-normal text-ink-soft file:mr-3 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:text-xs file:font-medium file:text-cream"
        />
        <span className="text-xs font-normal text-ink-soft">Plays right on the homepage. Up to 100 MB — export at 720p to keep it light.</span>
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input name="url" placeholder="Instagram link (optional)" className="flex-1" />
        <Input name="caption" placeholder="Caption (optional)" className="sm:w-48" />
        <Button type="submit" disabled={busy} size="sm">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Add
        </Button>
      </div>
      {status && <p className="text-xs text-ink-soft">{status}</p>}
      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}
    </form>
  );
}

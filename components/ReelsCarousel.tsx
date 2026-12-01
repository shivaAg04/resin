"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils/format";
import type { Reel } from "@/types";

// Instagram's embed page: a 54px profile header, then the media at 4:5,
// then likes/comments. We show only the media by clipping the iframe.
const IG_HEADER_PX = 54;

/**
 * Homepage reels, 3 across on desktop (2 on mobile), swipe or arrows for
 * more. A reel with an uploaded video plays right here (muted autoplay while
 * on screen, tap for sound). Otherwise it shows Instagram's player cropped to
 * just the video; Instagram decides whether that plays in place — reels with
 * licensed music open on Instagram instead, and that can't be changed from
 * outside its iframe.
 */
export function ReelsCarousel({ reels }: { reels: Reel[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [soundOn, setSoundOn] = useState<string | null>(null);
  const shown = reels.filter((r) => r.video_url || r.url);
  // Instagram only gives us a 4:5 frame, so keep every tile the same shape
  // unless all reels are our own 9:16 videos.
  const allVideos = shown.every((r) => r.video_url);

  function scroll(direction: 1 | -1) {
    const track = trackRef.current;
    const tile = track?.firstElementChild as HTMLElement | null;
    if (!track || !tile) return;
    track.scrollBy({ left: direction * (tile.offsetWidth + 12), behavior: "smooth" });
  }

  const arrowClasses =
    "absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink shadow-md ring-1 ring-ink/10 transition-transform hover:scale-105 active:scale-95 sm:flex";

  return (
    <div className="relative mx-auto w-full max-w-4xl" role="group" aria-roledescription="carousel" aria-label="Reels">
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {shown.map((reel) => (
          <div
            key={reel.id}
            className={cn(
              "relative w-[calc((100%-12px)/2)] shrink-0 snap-start overflow-hidden rounded-lg bg-ink/5 sm:w-[calc((100%-24px)/3)]",
              allVideos ? "aspect-[9/16]" : "aspect-[4/5]",
            )}
          >
            {reel.video_url ? (
              <ReelVideo
                reel={reel}
                soundOn={soundOn === reel.id}
                onToggleSound={() => setSoundOn((current) => (current === reel.id ? null : reel.id))}
              />
            ) : (
              <InstagramTile url={reel.url!} caption={reel.caption} />
            )}
          </div>
        ))}
      </div>

      {shown.length > 3 && (
        <>
          <button type="button" onClick={() => scroll(-1)} aria-label="Previous reels" className={cn(arrowClasses, "-left-14")}>
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => scroll(1)} aria-label="Next reels" className={cn(arrowClasses, "-right-14")}>
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}
    </div>
  );
}

function InstagramTile({ url, caption }: { url: string; caption: string | null }) {
  const embedUrl = `${url.replace(/\/$/, "")}/embed/`;
  return (
    <iframe
      src={embedUrl}
      title={caption ?? "Spilled Colours reel on Instagram"}
      loading="lazy"
      scrolling="no"
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      // Shifted up by the header and made taller than the tile so only the
      // 4:5 media area is visible; the tile clips the rest.
      style={{ top: -IG_HEADER_PX, height: `calc(100% + ${IG_HEADER_PX + 200}px)` }}
      className="absolute left-0 w-full border-0"
    />
  );
}

function ReelVideo({ reel, soundOn, onToggleSound }: { reel: Reel; soundOn: boolean; onToggleSound: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Play only while mostly on screen; nothing downloads until then (preload="none").
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.6 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !soundOn;
    if (soundOn) video.play().catch(() => {});
  }, [soundOn]);

  return (
    <>
      <video
        ref={videoRef}
        src={reel.video_url ?? undefined}
        poster={reel.poster_url ?? undefined}
        muted
        loop
        playsInline
        preload="none"
        onClick={onToggleSound}
        className="h-full w-full cursor-pointer object-cover"
        aria-label={reel.caption ?? "Spilled Colours reel"}
      />
      <button
        type="button"
        onClick={onToggleSound}
        aria-label={soundOn ? "Mute reel" : "Play with sound"}
        className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white"
      >
        {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
      </button>
    </>
  );
}

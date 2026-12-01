-- Reels can carry their own video file (stored in R2) so the homepage plays
-- them in place, without Instagram's embed. The Instagram link becomes
-- optional; a reel without a video still falls back to the Instagram embed.
alter table reels add column if not exists video_url text;
alter table reels add column if not exists poster_url text;
alter table reels alter column url drop not null;

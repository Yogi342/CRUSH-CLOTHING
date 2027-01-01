import {useEffect, useRef, useState} from 'react';
import {trackGA4Interaction} from '~/lib/ga4';
import {trackClarityEvent} from '~/lib/clarity';

export interface ProductVideoItem {
  id: string;
  url: string;
  posterUrl?: string | null;
  caption?: string;
  label?: string;
  mimeType?: string;
}

export function ProductVideoSection({
  videos,
  productHandle,
}: {
  videos: ProductVideoItem[];
  productHandle: string;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      {rootMargin: '200px'},
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (!videos || videos.length === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      aria-label="See It in Real Life"
      className="mt-12 sm:mt-16 pt-10 border-t border-neutral-100"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
        <div>
          <span className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-neutral-400 block mb-1">
            Product &amp; Try-On Videos
          </span>
          <h2 className="font-serif font-normal text-2xl sm:text-3xl text-neutral-900 m-0">
            See It in Real Life
          </h2>
        </div>
        <p className="font-body text-xs text-neutral-500 m-0">
          Real movement, fabric drape, and fit details.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {videos.map((video, idx) => (
          <VideoCard
            key={video.id || video.url || idx}
            video={video}
            shouldLoad={isVisible}
            productHandle={productHandle}
            index={idx}
          />
        ))}
      </div>
    </section>
  );
}

function VideoCard({
  video,
  shouldLoad,
  productHandle,
  index,
}: {
  video: ProductVideoItem;
  shouldLoad: boolean;
  productHandle: string;
  index: number;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const trackedRef = useRef(false);

  const handleTogglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setIsPlaying(true);
      if (!trackedRef.current) {
        trackedRef.current = true;
        trackGA4Interaction('product_video_played', {
          product_handle: productHandle,
          video_index: index,
        });
        trackClarityEvent('product_video_played');
      }
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleToggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-[#E7E0D6] bg-[#141210] relative aspect-[9/16] max-h-[520px] w-full">
      {shouldLoad ? (
        <video
          ref={videoRef}
          src={video.url}
          poster={video.posterUrl || undefined}
          muted={isMuted}
          playsInline
          loop
          preload="metadata"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          className="w-full h-full object-cover"
          aria-label={video.caption || `Product video ${index + 1}`}
        >
          <track kind="captions" />
        </video>
      ) : (
        <div className="w-full h-full flex items-center justify-center text-white/60 font-display text-xs uppercase tracking-widest">
          Loading video…
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-center justify-between gap-2">
        <div className="min-w-0">
          {video.label && (
            <span className="font-display text-[9px] font-bold uppercase tracking-wider text-white/80 block">
              {video.label}
            </span>
          )}
          {video.caption && (
            <p className="font-body text-xs text-white truncate m-0">
              {video.caption}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            className="rounded-full bg-white/90 hover:bg-white text-[#1C1917] px-3 py-1.5 font-display text-[10px] font-bold uppercase tracking-wider border-0 cursor-pointer"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
            className="rounded-full bg-black/60 hover:bg-black/80 text-white px-2.5 py-1.5 font-display text-[10px] font-semibold uppercase tracking-wider border border-white/30 cursor-pointer"
          >
            {isMuted ? 'Muted' : 'Sound'}
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { useInView } from "react-intersection-observer";
import { BrowserStage } from "./stage";

/*
 * A muted loop recorded frame by frame from a project's own 3D scene (headless Chrome + ffmpeg).
 * Keeps three.js out of the portfolio bundle. Plays only while in view; the poster stays with reduced motion.
 */
export default function VideoLoop({ url, src, poster }: { url: string; src: string; poster: string }) {
  const reduce = useReducedMotion();
  const video = useRef<HTMLVideoElement>(null);
  const { ref, inView } = useInView({ threshold: 0.25 });

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (inView && !reduce) el.play().catch(() => {});
    else el.pause();
  }, [inView, reduce]);

  return (
    <BrowserStage url={url} inViewRef={ref}>
      <video
        ref={video}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden
        className="h-full w-full object-cover"
      />
    </BrowserStage>
  );
}

"use client";

import { useEffect, useState } from "react";

import { TOUR_IMAGES } from "@/components/onboarding/tour-steps";
import { cn } from "@/lib/utils";

export const TOUR_EASE = [0.22, 1, 0.36, 1];

const loadedImages = new Set();

/**
 * Gently preloads tour screenshots after mount so stepping between slides is
 * instant without blocking initial paint.
 */
export function usePreloadTourImages(currentIndex) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const priority = [
      TOUR_IMAGES[currentIndex],
      TOUR_IMAGES[currentIndex + 1],
      TOUR_IMAGES[currentIndex - 1],
    ].filter(Boolean);

    const rest = TOUR_IMAGES.filter((src) => !priority.includes(src));
    const ordered = [...priority, ...rest];
    const imgs = ordered
      .filter((src) => !loadedImages.has(src))
      .map((src) => {
        const img = new window.Image();
        img.decoding = "async";
        img.onload = () => {
          loadedImages.add(src);
        };
        img.src = src;
        return img;
      });

    return () => {
      imgs.length = 0;
    };
  }, [currentIndex]);
}

/**
 * Displays a real Waitlyze product screenshot inside an elevated application
 * frame on a subtle dotted stage canvas. Uses native responsive image scaling
 * so text and UI chrome stay sharp across desktop, laptop, and mobile widths.
 */
export function TourStage({ src, alt, className }) {
  const [loadedSrc, setLoadedSrc] = useState(() => (loadedImages.has(src) ? src : null));
  const isLoaded = loadedImages.has(src) || loadedSrc === src;

  const markLoaded = () => {
    loadedImages.add(src);
    setLoadedSrc(src);
  };

  return (
    <div
      className={cn(
        "relative flex h-full w-full items-center justify-center overflow-hidden bg-product-bg-inset p-3.5 pb-0 select-none max-[920px]:p-2.5 max-[920px]:pb-0",
        className,
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: "radial-gradient(circle, hsl(210 4% 58% / 0.32) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
        aria-hidden="true"
      />

      <div className="relative h-full w-full overflow-hidden rounded-t-[11px] bg-white shadow-[0_18px_48px_-24px_rgba(0,22,13,0.22)] ring-1 ring-product-border-subtle">
        {!isLoaded && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-product-bg-inset/70 motion-safe:animate-pulse"
          />
        )}
        <img
          src={src}
          alt={alt}
          width={1920}
          height={1200}
          draggable={false}
          loading="eager"
          decoding="async"
          onLoad={markLoaded}
          onError={markLoaded}
          className={cn(
            "block h-full w-full object-cover object-top transition-opacity duration-200 select-none motion-reduce:transition-none",
            isLoaded ? "opacity-100" : "opacity-0",
          )}
        />
      </div>
    </div>
  );
}

import React from "react";
import { interpolate } from "remotion";

import { RealVideoStage, StudioBackdrop } from "../components/Primitives";
import { arrivalEasing, easeRange } from "../motion/easing";

/**
 * Scene 06 — Form Insights, Attribution & Saved Audiences (50.11s -> 59.38s, dur 9.27s)
 * Uses REAL 60fps capture: clip_06_insights_audiences.mp4
 * VO: "See where people drop off, which posts bring real signups, and what your audience
 *      actually wants — then tag and group your best leads in one click."
 */
export const Scene06InsightsAudiences: React.FC<{ localSec: number; fps: number }> = ({
  localSec,
  fps,
}) => {
  const f = localSec * fps;
  const winIn = easeRange(f, 0, 22, 0, 1, arrivalEasing);

  const camZoom = interpolate(f, [0, 556], [1.02, 1.07], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <StudioBackdrop tone="clean">
      <div
        style={{
          position: "absolute",
          left: 110,
          right: 110,
          top: 56,
          display: "flex",
          justifyContent: "center",
          opacity: winIn,
          transform: `translate3d(0, ${(1 - winIn) * 28}px, 0)`,
        }}
      >
        <RealVideoStage
          src="clip_06_insights_audiences.mp4"
          width={1520}
          height={910}
          playbackRate={1.86}
          scale={camZoom}
          originX="50%"
          originY="18%"
        />
      </div>
    </StudioBackdrop>
  );
};

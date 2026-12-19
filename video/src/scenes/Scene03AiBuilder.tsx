import React from "react";
import { interpolate } from "remotion";

import { RealVideoStage, StudioBackdrop } from "../components/Primitives";
import { arrivalEasing, easeKeyframes, easeRange, travelEasing } from "../motion/easing";

/**
 * Scene 03 — AI Draft to Visual Studio (17.73s -> 28.06s, dur 10.33s)
 * Uses REAL 60fps capture clip_03_ai_builder.mp4 in pinned bottom-bleed framing.
 */
export const Scene03AiBuilder: React.FC<{ localSec: number; fps: number }> = ({
  localSec,
  fps,
}) => {
  const f = localSec * fps;
  const winIn = easeRange(f, 0, 22, 0, 1, arrivalEasing);

  const camScale = easeKeyframes(
    f,
    [0, 120, 320, 620],
    [1.0, 1.04, 1.05, 1.07],
    travelEasing,
  );
  const subtleDrift = interpolate(f, [0, 620], [0, -8], {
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
          bottom: 0,
          display: "flex",
          justifyContent: "center",
          opacity: winIn,
          transform: `translate3d(0, ${(1 - winIn) * 28}px, 0)`,
        }}
      >
        <RealVideoStage
          src="clip_03_ai_builder.mp4"
          width={1680}
          height={1024}
          playbackRate={1.18}
          scale={camScale}
          originX="50%"
          originY="0%"
          panY={subtleDrift}
          bottomBleed
        />
      </div>
    </StudioBackdrop>
  );
};

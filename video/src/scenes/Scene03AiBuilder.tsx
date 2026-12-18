import React from "react";
import { interpolate } from "remotion";

import { RealVideoStage, StudioBackdrop } from "../components/Primitives";
import { arrivalEasing, easeKeyframes, easeRange, travelEasing } from "../motion/easing";

/**
 * Scene 03 — AI Draft to Visual Studio (17.73s -> 28.06s, dur 10.33s)
 * Uses REAL 60fps capture: clip_03_ai_builder.mp4
 * VO: "Start with a sentence and let AI build your first draft — or pick a template and switch
 *      between a launch page, multi-step form, or one question at a time."
 */
export const Scene03AiBuilder: React.FC<{ localSec: number; fps: number }> = ({
  localSec,
  fps,
}) => {
  const f = localSec * fps;
  const winIn = easeRange(f, 0, 22, 0, 1, arrivalEasing);

  // Focal camera choreography locked to the real AI panel -> live canvas & mode switch
  const camScale = easeKeyframes(
    f,
    [0, 60, 240, 340, 580],
    [1.02, 1.16, 1.14, 1.04, 1.08],
    travelEasing,
  );
  const camPanY = easeKeyframes(
    f,
    [0, 60, 240, 340, 580],
    [0, -16, -24, -12, -32],
    travelEasing,
  );
  const subtleDrift = interpolate(f, [0, 620], [0, -10], {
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
          transform: `translate3d(0, ${(1 - winIn) * 32}px, 0)`,
        }}
      >
        <RealVideoStage
          src="clip_03_ai_builder.mp4"
          width={1520}
          height={910}
          playbackRate={1.18}
          scale={camScale}
          originX="50%"
          originY="22%"
          panY={camPanY + subtleDrift}
        />
      </div>
    </StudioBackdrop>
  );
};

import React from "react";
import { interpolate } from "remotion";

import { RealCaptureFrame, StudioBackdrop, WaitlyzeWordmark } from "../components/Primitives";
import { arrivalEasing, easeRange, travelEasing } from "../motion/easing";
import { WL } from "../theme";

/**
 * Scene 02 — The Turn: Meet Waitlyze + Real Projects Overview (11.05s -> 17.73s, dur 6.68s)
 * VO: "There's a calmer way. Meet Waitlyze — waitlists and forms, together in one place."
 * Starts with the clean Waitlyze wordmark reveal -> glides upward to reveal the REAL 2x capture
 * of /waitlists showing Waitlists and Forms side by side in pinned bottom-bleed framing.
 */
export const Scene02MeetWaitlyze: React.FC<{ localSec: number; fps: number }> = ({
  localSec,
  fps,
}) => {
  const f = localSec * fps;

  // 0..1.5s: Wordmark entrance ("There's a calmer way. Meet Waitlyze")
  const b1 = easeRange(f, 8, 28, 0, 1, arrivalEasing);
  const b2 = easeRange(f, 12, 32, 0, 1, arrivalEasing);
  const b3 = easeRange(f, 16, 36, 0, 1, arrivalEasing);
  const wordIn = easeRange(f, 22, 46, 0, 1, travelEasing);
  const dotIn = easeRange(f, 38, 56, 0, 1, arrivalEasing);

  // 2.6s (f=156): Wordmark lifts smoothly out as the real Projects Overview glides into pinned bottom bleed
  const revealUi = easeRange(f, 148, 190, 0, 1, travelEasing);
  const uiScale = interpolate(f, [156, 400], [1.0, 1.04], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <StudioBackdrop tone="clean">
      {/* Brand reveal mark */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
          opacity: 1 - revealUi,
          transform: `translate3d(0, ${-revealUi * 48}px, 0) scale(${(1 - revealUi * 0.05).toFixed(4)})`,
        }}
      >
        <WaitlyzeWordmark
          size={108}
          barProgress={[b1, b2, b3]}
          wordOpacity={wordIn}
          dotScale={dotIn}
        />
        <div
          style={{
            fontFamily: WL.fontSans,
            fontSize: 24,
            fontWeight: 500,
            color: WL.textSecondary,
            letterSpacing: "-0.01em",
            opacity: wordIn,
          }}
        >
          Waitlists and forms, together in one place.
        </div>
      </div>

      {/* Real 2x Projects Overview — Pinned Bottom Bleed (top/left/right gutter = 110px, bleeds cleanly off bottom) */}
      {revealUi > 0.01 && (
        <div
          style={{
            position: "absolute",
            left: 110,
            right: 110,
            top: 76,
            bottom: 0,
            display: "flex",
            justifyContent: "center",
            opacity: revealUi,
            transform: `translate3d(0, ${(1 - revealUi) * 64}px, 0)`,
          }}
        >
          <RealCaptureFrame
            src="still_02_projects_overview.png"
            width={1700}
            height={1020}
            scale={uiScale}
            originX="50%"
            originY="12%"
            bottomBleed
          />
        </div>
      )}
    </StudioBackdrop>
  );
};

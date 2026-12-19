import React from "react";
import { Sequence, interpolate } from "remotion";

import { RealVideoStage, StudioBackdrop } from "../components/Primitives";
import { arrivalEasing, easeRange, travelEasing } from "../motion/easing";
import { WL } from "../theme";

/**
 * Scene 05 — Viral Waitlists, Verified Spots & Fraud Review (38.92s -> 50.11s, dur 11.19s)
 * Pinned bottom-bleed stage transitioning cleanly from real waitlist confirmation to fraud review.
 */
export const Scene05WaitlistFraud: React.FC<{ localSec: number; fps: number }> = ({
  localSec,
  fps,
}) => {
  const f = localSec * fps;
  const winIn = easeRange(f, 0, 22, 0, 1, arrivalEasing);

  const fraudStart = 314;
  const fraudPhase = easeRange(f, fraudStart, fraudStart + 30, 0, 1, travelEasing);

  const joinZoom = interpolate(f, [0, fraudStart + 10], [1.02, 1.08], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fraudZoom = interpolate(f, [fraudStart, 670], [1.02, 1.08], {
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
          transform: `translate3d(0, ${(1 - winIn) * 24}px, 0)`,
        }}
      >
        <div
          style={{
            width: 1680,
            height: 1024,
            borderRadius: `${WL.radiusWindow}px ${WL.radiusWindow}px 0 0`,
            border: "1px solid rgba(0, 0, 0, 0.08)",
            borderBottom: "none",
            backgroundColor: WL.white,
            boxShadow: WL.shadowHero,
            overflow: "hidden",
            position: "relative",
          }}
        >
          {fraudPhase < 0.99 && (
            <div style={{ position: "absolute", inset: 0, opacity: 1 - fraudPhase }}>
              <RealVideoStage
                src="clip_05a_waitlist_join.mp4"
                width={1680}
                height={1024}
                playbackRate={1.45}
                scale={joinZoom}
                originX="58%"
                originY="0%"
                shadow="none"
                style={{ border: "none", borderRadius: 0 }}
              />
            </div>
          )}

          {fraudPhase > 0.01 && (
            <Sequence from={fraudStart}>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  opacity: fraudPhase,
                  transform: `translate3d(${(1 - fraudPhase) * 24}px, 0, 0)`,
                }}
              >
                <RealVideoStage
                  src="clip_05b_fraud_exclude.mp4"
                  width={1680}
                  height={1024}
                  playbackRate={1.36}
                  scale={fraudZoom}
                  originX="82%"
                  originY="0%"
                  shadow="none"
                  style={{ border: "none", borderRadius: 0 }}
                />
              </div>
            </Sequence>
          )}
        </div>
      </div>
    </StudioBackdrop>
  );
};

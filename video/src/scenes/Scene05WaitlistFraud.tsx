import React from "react";
import { Sequence, interpolate } from "remotion";

import { RealVideoStage, StudioBackdrop } from "../components/Primitives";
import { arrivalEasing, easeRange, travelEasing } from "../motion/easing";
import { WL } from "../theme";

/**
 * Scene 05 — Viral Waitlists, Verified Spots & Real Bot/Fraud Review (38.92s -> 50.11s, dur 11.19s)
 * Uses REAL 60fps clips:
 *  - clip_05a_waitlist_join.mp4 (real hosted waitlist -> real live queue spot + invite link confirmation)
 *  - clip_05b_fraud_exclude.mp4 (real Referral Review drawer excluding duplicate signup live)
 * VO: "Launching something new? Every real signup gets their live spot in line and a personal invite link —
 *      while built-in bot protection stops fake accounts before they steal referral spots."
 */
export const Scene05WaitlistFraud: React.FC<{ localSec: number; fps: number }> = ({
  localSec,
  fps,
}) => {
  const f = localSec * fps;
  const winIn = easeRange(f, 0, 22, 0, 1, arrivalEasing);

  // Switch cleanly from public waitlist confirmation -> Fraud Review drawer at ~5.23s (f=314)
  const fraudStart = 314;
  const fraudPhase = easeRange(f, fraudStart, fraudStart + 30, 0, 1, travelEasing);

  const joinZoom = interpolate(f, [0, fraudStart + 10], [1.04, 1.12], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fraudZoom = interpolate(f, [fraudStart, 670], [1.02, 1.09], {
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
        <div
          style={{
            width: 1520,
            height: 910,
            borderRadius: WL.radiusWindow,
            border: `1px solid ${WL.border}`,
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
                width={1520}
                height={910}
                playbackRate={1.45}
                scale={joinZoom}
                originX="58%"
                originY="28%"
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
                  transform: `translate3d(${(1 - fraudPhase) * 28}px, 0, 0)`,
                }}
              >
                <RealVideoStage
                  src="clip_05b_fraud_exclude.mp4"
                  width={1520}
                  height={910}
                  playbackRate={1.36}
                  scale={fraudZoom}
                  originX="88%"
                  originY="12%"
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

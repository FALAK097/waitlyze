import React from "react";
import { interpolate } from "remotion";

import { RealCaptureFrame, RealVideoStage, StudioBackdrop } from "../components/Primitives";
import { arrivalEasing, easeRange, travelEasing } from "../motion/easing";

/**
 * Scene 04 — Smart Conversational Forms, Logic & Paid Deposits (28.06s -> 38.92s, dur 10.86s)
 * Clean full-stage pinned bottom-bleed crossfade between conversational form flow and paid deposit step.
 */
export const Scene04FormsLogicPay: React.FC<{ localSec: number; fps: number }> = ({
  localSec,
  fps,
}) => {
  const f = localSec * fps;
  const winIn = easeRange(f, 0, 22, 0, 1, arrivalEasing);

  // Clean crossfade into real Paid Deposit step (~6.85s -> f=412)
  const payPhase = easeRange(f, 412, 444, 0, 1, travelEasing);

  const formZoom = interpolate(f, [0, 420], [1.03, 1.09], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const payZoom = interpolate(f, [412, 650], [1.04, 1.09], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <StudioBackdrop tone="clean">
      {payPhase < 0.99 && (
        <div
          style={{
            position: "absolute",
            left: 110,
            right: 110,
            top: 56,
            bottom: 0,
            display: "flex",
            justifyContent: "center",
            opacity: winIn * (1 - payPhase),
            transform: `translate3d(0, ${(1 - winIn) * 24 - payPhase * 12}px, 0)`,
          }}
        >
          <RealVideoStage
            src="clip_04_conversational_form.mp4"
            width={1680}
            height={1024}
            playbackRate={1.92}
            scale={formZoom}
            originX="50%"
            originY="18%"
            bottomBleed
          />
        </div>
      )}

      {payPhase > 0.01 && (
        <div
          style={{
            position: "absolute",
            left: 110,
            right: 110,
            top: 56,
            bottom: 0,
            display: "flex",
            justifyContent: "center",
            opacity: payPhase,
            transform: `translate3d(0, ${(1 - payPhase) * 20}px, 0)`,
            zIndex: 20,
          }}
        >
          <RealCaptureFrame
            src="still_04_paid_deposit.png"
            width={1680}
            height={1024}
            scale={payZoom}
            originX="50%"
            originY="12%"
            bottomBleed
          />
        </div>
      )}
    </StudioBackdrop>
  );
};

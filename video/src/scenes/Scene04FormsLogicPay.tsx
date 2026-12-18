import React from "react";
import { interpolate } from "remotion";

import { KeycapBadge, RealCaptureFrame, RealVideoStage, StudioBackdrop } from "../components/Primitives";
import { arrivalEasing, easeRange, travelEasing } from "../motion/easing";
import { WL } from "../theme";

/**
 * Scene 04 — Smart Conversational Forms, Logic & Paid Deposits (28.06s -> 38.92s, dur 10.86s)
 * Uses REAL 60fps capture clip_04_conversational_form.mp4 + REAL still_04_paid_deposit.png
 * VO: "Ask the right questions with ratings, file uploads, and smart rules that score leads,
 *      show tailored endings, and even collect payments or deposits right inside your form."
 */
export const Scene04FormsLogicPay: React.FC<{ localSec: number; fps: number }> = ({
  localSec,
  fps,
}) => {
  const f = localSec * fps;
  const winIn = easeRange(f, 0, 22, 0, 1, arrivalEasing);

  // Subtle Stageshow keycap cue early while navigating conversational questions
  const keycapIn =
    easeRange(f, 48, 66, 0, 1, arrivalEasing) *
    (1 - easeRange(f, 210, 232, 0, 1, travelEasing));

  // Paid deposit real card slides in cleanly on "and even collect payments or deposits" (~7.0s -> f=420)
  const payPhase = easeRange(f, 412, 444, 0, 1, travelEasing);

  const formZoom = interpolate(f, [0, 420], [1.06, 1.14], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const payZoom = interpolate(f, [412, 650], [1.14, 1.2], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <StudioBackdrop tone="clean">
      {/* Main real conversational form flow */}
      <div
        style={{
          position: "absolute",
          left: 110 + payPhase * -90,
          right: 110,
          top: 56,
          display: "flex",
          justifyContent: "center",
          opacity: winIn * (1 - payPhase * 0.35),
          transform: `translate3d(0, ${(1 - winIn) * 28}px, 0) scale(${(1 - payPhase * 0.04).toFixed(4)})`,
        }}
      >
        <RealVideoStage
          src="clip_04_conversational_form.mp4"
          width={1480}
          height={900}
          playbackRate={1.92}
          scale={formZoom}
          originX="50%"
          originY="44%"
        />
      </div>

      {/* Subtle Stageshow keycap hint over quiet corner */}
      <div
        style={{
          position: "absolute",
          right: 144,
          top: 96,
          zIndex: 25,
          transform: `translate3d(0, ${(1 - keycapIn) * 10}px, 0)`,
        }}
      >
        <KeycapBadge keys={["1–9", "↵"]} label="Keyboard shortcuts" opacity={keycapIn} />
      </div>

      {/* Overlapping Real Window: Paid Deposit form step (still_04_paid_deposit.png) */}
      {payPhase > 0.01 && (
        <div
          style={{
            position: "absolute",
            right: 110,
            top: 84,
            opacity: payPhase,
            transform: `translate3d(${(1 - payPhase) * 64}px, 0, 0)`,
            zIndex: 35,
          }}
        >
          <RealCaptureFrame
            src="still_04_paid_deposit.png"
            width={1160}
            height={850}
            scale={payZoom}
            originX="50%"
            originY="38%"
            shadow={WL.shadowFloat}
          />
        </div>
      )}
    </StudioBackdrop>
  );
};

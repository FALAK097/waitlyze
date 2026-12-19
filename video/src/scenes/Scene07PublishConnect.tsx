import React from "react";
import { interpolate } from "remotion";

import { RealCaptureFrame, StudioBackdrop } from "../components/Primitives";
import { arrivalEasing, easeRange, travelEasing } from "../motion/easing";

/**
 * Scene 07 — Publish Anywhere, Broadcast Waves & Connected Apps (59.38s -> 71.03s, dur 11.65s)
 * 4 clean sequential full-stage bottom-bleed crossfades with intact navbars throughout.
 */
export const Scene07PublishConnect: React.FC<{ localSec: number; fps: number }> = ({
  localSec,
  fps,
}) => {
  const f = localSec * fps;

  const winIn = easeRange(f, 0, 22, 0, 1, arrivalEasing);
  const embedPhase = easeRange(f, 108, 134, 0, 1, travelEasing);
  const emailPhase = easeRange(f, 222, 248, 0, 1, travelEasing);
  const appsPhase = easeRange(f, 348, 376, 0, 1, travelEasing);

  const domainZoom = interpolate(f, [0, 134], [1.0, 1.05], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const embedZoom = interpolate(f, [108, 248], [1.0, 1.05], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const emailZoom = interpolate(f, [222, 376], [1.0, 1.05], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const appsZoom = interpolate(f, [348, 695], [1.0, 1.05], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const stageStyle: React.CSSProperties = {
    position: "absolute",
    left: 110,
    right: 110,
    top: 56,
    bottom: 0,
    display: "flex",
    justifyContent: "center",
  };

  return (
    <StudioBackdrop tone="clean">
      {/* Beat A1: Custom Domain Active */}
      {embedPhase < 0.99 && (
        <div
          style={{
            ...stageStyle,
            opacity: winIn * (1 - embedPhase),
            transform: `translate3d(0, ${(1 - winIn) * 24}px, 0)`,
            zIndex: 10,
          }}
        >
          <RealCaptureFrame
            src="still_07a_custom_domain.png"
            width={1680}
            height={1024}
            scale={domainZoom}
            originX="50%"
            originY="0%"
            bottomBleed
          />
        </div>
      )}

      {/* Beat A2: Website Embed */}
      {embedPhase > 0.01 && emailPhase < 0.99 && (
        <div
          style={{
            ...stageStyle,
            opacity: embedPhase * (1 - emailPhase),
            transform: `translate3d(0, ${(1 - embedPhase) * 18}px, 0)`,
            zIndex: 15,
          }}
        >
          <RealCaptureFrame
            src="still_07a_publish_domain.png"
            width={1680}
            height={1024}
            scale={embedZoom}
            originX="50%"
            originY="0%"
            bottomBleed
          />
        </div>
      )}

      {/* Beat B: Cohort Broadcasts */}
      {emailPhase > 0.01 && appsPhase < 0.99 && (
        <div
          style={{
            ...stageStyle,
            opacity: emailPhase * (1 - appsPhase),
            transform: `translate3d(0, ${(1 - emailPhase) * 18}px, 0)`,
            zIndex: 20,
          }}
        >
          <RealCaptureFrame
            src="still_07b_broadcasts.png"
            width={1680}
            height={1024}
            scale={emailZoom}
            originX="50%"
            originY="0%"
            bottomBleed
          />
        </div>
      )}

      {/* Beat C: Integrations */}
      {appsPhase > 0.01 && (
        <div
          style={{
            ...stageStyle,
            opacity: appsPhase,
            transform: `translate3d(0, ${(1 - appsPhase) * 18}px, 0)`,
            zIndex: 25,
          }}
        >
          <RealCaptureFrame
            src="still_07c_integrations.png"
            width={1680}
            height={1024}
            scale={appsZoom}
            originX="50%"
            originY="0%"
            bottomBleed
          />
        </div>
      )}
    </StudioBackdrop>
  );
};

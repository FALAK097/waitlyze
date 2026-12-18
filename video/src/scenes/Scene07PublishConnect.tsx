import React from "react";
import { interpolate } from "remotion";

import { RealCaptureFrame, StudioBackdrop } from "../components/Primitives";
import { arrivalEasing, easeRange, travelEasing } from "../motion/easing";
import { WL } from "../theme";

/**
 * Scene 07 — Publish Anywhere, Broadcast Waves & Connected Apps (59.38s -> 71.03s, dur 11.65s)
 * Uses REAL 2x captures:
 *  - still_07a_custom_domain.png (waitlist.kova.design Active)
 *  - still_07a_publish_domain.png (5 Embed modes)
 *  - still_07b_broadcasts.png (Cohort waves composer)
 *  - still_07c_integrations.png (Slack, Notion, HubSpot, Google Sheets Connected)
 * VO: "Publish on your own domain, embed it anywhere on your site, email your top supporters
 *      in waves, and connect Slack, Notion, HubSpot, and over a thousand apps you already use."
 */
export const Scene07PublishConnect: React.FC<{ localSec: number; fps: number }> = ({
  localSec,
  fps,
}) => {
  const f = localSec * fps;

  // Beat A: Custom domain -> overlapping Embed panel at 1.85s (f=111)
  const winIn = easeRange(f, 0, 22, 0, 1, arrivalEasing);
  const embedOver = easeRange(f, 108, 138, 0, 1, travelEasing);

  // Beat B: Broadcasts slide in cleanly at 3.70s (f=222)
  const emailPhase = easeRange(f, 218, 248, 0, 1, travelEasing);

  // Beat C: Integrations hub arrives at 5.85s (f=351) with slow focal zoom on Connected cards
  const appsPhase = easeRange(f, 348, 378, 0, 1, travelEasing);

  const domainZoom = interpolate(f, [0, 140], [1.08, 1.16], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const embedZoom = interpolate(f, [108, 240], [1.08, 1.14], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const emailZoom = interpolate(f, [218, 370], [1.02, 1.08], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const appsZoom = interpolate(f, [348, 695], [1.04, 1.12], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <StudioBackdrop tone="clean">
      {/* Beat A1: Custom Domain Active */}
      {emailPhase < 0.99 && (
        <div
          style={{
            position: "absolute",
            left: 110 - embedOver * 32,
            top: 66,
            opacity: winIn * (1 - emailPhase),
            transform: `translate3d(0, ${(1 - winIn) * 28}px, 0) scale(${(1 - embedOver * 0.03).toFixed(4)})`,
          }}
        >
          <RealCaptureFrame
            src="still_07a_custom_domain.png"
            width={1320}
            height={850}
            scale={domainZoom}
            originX="42%"
            originY="36%"
          />
        </div>
      )}

      {/* Beat A2: Overlapping Website Embed Modes */}
      {embedOver > 0.01 && emailPhase < 0.99 && (
        <div
          style={{
            position: "absolute",
            right: 110,
            top: 96,
            opacity: embedOver * (1 - emailPhase),
            transform: `translate3d(${(1 - embedOver) * 64}px, 0, 0)`,
            zIndex: 20,
          }}
        >
          <RealCaptureFrame
            src="still_07a_publish_domain.png"
            width={1240}
            height={820}
            scale={embedZoom}
            originX="48%"
            originY="40%"
            shadow={WL.shadowFloat}
          />
        </div>
      )}

      {/* Beat B: Cohort Broadcast Composer */}
      {emailPhase > 0.01 && appsPhase < 0.99 && (
        <div
          style={{
            position: "absolute",
            left: 110,
            right: 110,
            top: 64,
            display: "flex",
            justifyContent: "center",
            opacity: emailPhase * (1 - appsPhase),
            transform: `translate3d(${(1 - emailPhase) * 44 - appsPhase * 32}px, 0, 0)`,
            zIndex: 25,
          }}
        >
          <RealCaptureFrame
            src="still_07b_broadcasts.png"
            width={1500}
            height={880}
            scale={emailZoom}
            originX="48%"
            originY="24%"
          />
        </div>
      )}

      {/* Beat C: Integrations Hub (Slack, Notion, HubSpot, Google Sheets Connected) */}
      {appsPhase > 0.01 && (
        <div
          style={{
            position: "absolute",
            left: 110,
            right: 110,
            top: 64,
            bottom: 0,
            display: "flex",
            justifyContent: "center",
            opacity: appsPhase,
            transform: `translate3d(${(1 - appsPhase) * 48}px, 0, 0)`,
            zIndex: 30,
          }}
        >
          <RealCaptureFrame
            src="still_07c_integrations.png"
            width={1520}
            height={1016}
            scale={appsZoom}
            originX="56%"
            originY="28%"
            bottomBleed
          />
        </div>
      )}
    </StudioBackdrop>
  );
};

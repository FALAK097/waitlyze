import React from "react";
import { interpolate } from "remotion";

import { RealCaptureFrame, StudioBackdrop, WaitlyzeWordmark } from "../components/Primitives";
import { arrivalEasing, easeRange, travelEasing } from "../motion/easing";
import { WL } from "../theme";

/**
 * Scene 08 — Never Shuts Off Payoff & Clean Minimal Outro (71.03s -> 84.67s, dur 13.64s)
 * Pure projects overview callback -> clean centered Waitlyze outro with typography-only pricing line.
 */
export const Scene08PayoffOutro: React.FC<{ localSec: number; fps: number }> = ({
  localSec,
  fps,
}) => {
  const f = localSec * fps;

  // Part A (0..3.6s): Real Projects Overview callback without floating helper badge
  const overviewIn = easeRange(f, 0, 22, 0, 1, arrivalEasing);
  const overviewZoom = interpolate(f, [0, 225], [1.0, 1.04], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Part B (3.65s -> end, f=214): Clean transition to Waitlyze wordmark & centered typography outro
  const outroPhase = easeRange(f, 214, 248, 0, 1, travelEasing);

  const b1 = easeRange(f, 232, 254, 0, 1, arrivalEasing);
  const b2 = easeRange(f, 236, 258, 0, 1, arrivalEasing);
  const b3 = easeRange(f, 240, 262, 0, 1, arrivalEasing);
  const wordIn = easeRange(f, 246, 272, 0, 1, travelEasing);
  const dotIn = easeRange(f, 262, 282, 0, 1, arrivalEasing);

  const headlineIn = easeRange(f, 268, 300, 0, 1, travelEasing);
  const sublineIn = easeRange(f, 290, 326, 0, 1, arrivalEasing);
  const ctaIn = easeRange(f, 510, 548, 0, 1, arrivalEasing);

  return (
    <StudioBackdrop tone="clean">
      {/* Part A: Pure Projects Overview */}
      {outroPhase < 0.99 && (
        <div
          style={{
            position: "absolute",
            left: 110,
            right: 110,
            top: 56,
            bottom: 0,
            display: "flex",
            justifyContent: "center",
            opacity: overviewIn * (1 - outroPhase),
            transform: `translate3d(0, ${(1 - overviewIn) * 24 - outroPhase * 20}px, 0)`,
          }}
        >
          <RealCaptureFrame
            src="still_02_projects_overview.png"
            width={1680}
            height={1024}
            scale={overviewZoom}
            originX="50%"
            originY="0%"
            bottomBleed
          />
        </div>
      )}

      {/* Part B: Clean Minimal Brand Outro (zero boxed/bordered pricing pills) */}
      {outroPhase > 0.01 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: outroPhase,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            paddingBottom: 64,
            gap: 22,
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
              fontFamily: WL.fontDisplay,
              fontSize: 38,
              fontWeight: 700,
              color: WL.ink,
              letterSpacing: "-0.03em",
              opacity: headlineIn,
              transform: `translate3d(0, ${(1 - headlineIn) * 12}px, 0)`,
              textAlign: "center",
            }}
          >
            Waitlists and forms that grow with you.
          </div>

          <div
            style={{
              fontFamily: WL.fontSans,
              fontSize: 22,
              fontWeight: 500,
              color: WL.textSecondary,
              letterSpacing: "-0.01em",
              opacity: sublineIn,
              transform: `translate3d(0, ${(1 - sublineIn) * 10}px, 0)`,
              textAlign: "center",
            }}
          >
            Free forever with 1 waitlist and 3 forms. Pro at $15/mo for unlimited everything.
          </div>

          <div
            style={{
              marginTop: 14,
              display: "inline-flex",
              alignItems: "center",
              gap: 22,
              opacity: ctaIn,
              transform: `translate3d(0, ${(1 - ctaIn) * 12}px, 0)`,
            }}
          >
            <div
              style={{
                height: 54,
                padding: "0 30px",
                borderRadius: WL.radiusPill,
                backgroundColor: WL.lime,
                color: WL.ink,
                fontFamily: WL.fontDisplay,
                fontSize: 19,
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                boxShadow: WL.shadowCard,
              }}
            >
              Start for free
            </div>
            <span
              style={{
                fontFamily: WL.fontMono,
                fontSize: 21,
                fontWeight: 700,
                color: WL.ink,
                letterSpacing: "0.02em",
              }}
            >
              waitlyze.com
            </span>
          </div>
        </div>
      )}
    </StudioBackdrop>
  );
};

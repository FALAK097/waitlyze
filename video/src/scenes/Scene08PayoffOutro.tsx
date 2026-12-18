import React from "react";
import { interpolate } from "remotion";

import {
  RealCaptureFrame,
  StatusPill,
  StudioBackdrop,
  WaitlyzeWordmark,
} from "../components/Primitives";
import { arrivalEasing, easeRange, travelEasing } from "../motion/easing";
import { WL } from "../theme";

/**
 * Scene 08 — Never Shuts Off Payoff & Clean Brand Outro (71.03s -> 84.67s, dur 13.64s)
 * VO: "And your forms never shut off when a post goes viral.
 *      Start free forever with a waitlist and three forms — or unlock everything for fifteen dollars a month. Waitlyze."
 */
export const Scene08PayoffOutro: React.FC<{ localSec: number; fps: number }> = ({
  localSec,
  fps,
}) => {
  const f = localSec * fps;

  // Part A (0..3.6s): Real Projects Overview with "Never shuts off" assurance pill
  const overviewIn = easeRange(f, 0, 22, 0, 1, arrivalEasing);
  const overviewZoom = interpolate(f, [0, 225], [1.0, 1.05], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const badgeIn = easeRange(f, 44, 72, 0, 1, arrivalEasing);

  // Part B (3.65s -> end, f=218): Clean transition to Waitlyze outro & Free / $15 Pro promise
  const outroPhase = easeRange(f, 214, 248, 0, 1, travelEasing);

  const b1 = easeRange(f, 232, 254, 0, 1, arrivalEasing);
  const b2 = easeRange(f, 236, 258, 0, 1, arrivalEasing);
  const b3 = easeRange(f, 240, 262, 0, 1, arrivalEasing);
  const wordIn = easeRange(f, 246, 272, 0, 1, travelEasing);
  const dotIn = easeRange(f, 262, 282, 0, 1, arrivalEasing);

  const headlineIn = easeRange(f, 268, 300, 0, 1, travelEasing);
  const tier1In = easeRange(f, 290, 322, 0, 1, arrivalEasing);
  const tier2In = easeRange(f, 450, 484, 0, 1, arrivalEasing);
  const ctaIn = easeRange(f, 520, 556, 0, 1, arrivalEasing);

  return (
    <StudioBackdrop tone="clean">
      {/* Part A: Real Projects Overview callback */}
      {outroPhase < 0.99 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: overviewIn * (1 - outroPhase),
            transform: `translate3d(0, ${(1 - overviewIn) * 28 - outroPhase * 28}px, 0)`,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 110,
              right: 110,
              top: 76,
              bottom: 0,
              display: "flex",
              justifyContent: "center",
            }}
          >
            <RealCaptureFrame
              src="still_02_projects_overview.png"
              width={1680}
              height={1004}
              scale={overviewZoom}
              originX="50%"
              originY="14%"
              bottomBleed
            />
          </div>

          <div
            style={{
              position: "absolute",
              bottom: 164,
              right: 170,
              opacity: badgeIn,
              transform: `translate3d(0, ${(1 - badgeIn) * 16}px, 0)`,
              padding: "16px 24px",
              borderRadius: 16,
              backgroundColor: WL.white,
              border: `1px solid rgba(25, 102, 64, 0.28)`,
              boxShadow: WL.shadowSatellite,
              display: "flex",
              alignItems: "center",
              gap: 12,
              zIndex: 30,
            }}
          >
            <StatusPill label="Unlimited responses" variant="verified" />
            <span
              style={{
                fontFamily: WL.fontDisplay,
                fontSize: 16,
                fontWeight: 700,
                color: WL.ink,
              }}
            >
              Forms never shut off
            </span>
          </div>
        </div>
      )}

      {/* Part B: Clean Pricing & Brand Outro */}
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
            paddingBottom: 60,
            gap: 24,
          }}
        >
          <WaitlyzeWordmark
            size={104}
            barProgress={[b1, b2, b3]}
            wordOpacity={wordIn}
            dotScale={dotIn}
          />

          <div
            style={{
              fontFamily: WL.fontDisplay,
              fontSize: 36,
              fontWeight: 700,
              color: WL.ink,
              letterSpacing: "-0.03em",
              opacity: headlineIn,
              transform: `translate3d(0, ${(1 - headlineIn) * 12}px, 0)`,
            }}
          >
            Waitlists &amp; forms that grow with you.
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 4 }}>
            <div
              style={{
                opacity: tier1In,
                transform: `translate3d(0, ${(1 - tier1In) * 14}px, 0)`,
                padding: "14px 22px",
                borderRadius: 14,
                backgroundColor: WL.white,
                border: `1px solid ${WL.border}`,
                boxShadow: WL.shadowCard,
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <StatusPill label="Free forever" variant="verified" />
              <span
                style={{
                  fontFamily: WL.fontSans,
                  fontSize: 16.5,
                  fontWeight: 600,
                  color: WL.ink,
                }}
              >
                1 waitlist · 3 forms · Unlimited collection
              </span>
            </div>

            <div
              style={{
                opacity: tier2In,
                transform: `translate3d(0, ${(1 - tier2In) * 14}px, 0)`,
                padding: "14px 22px",
                borderRadius: 14,
                backgroundColor: WL.white,
                border: `1px solid ${WL.border}`,
                boxShadow: WL.shadowCard,
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <StatusPill label="Pro · $15/mo flat" variant="lime" dot={false} />
              <span
                style={{
                  fontFamily: WL.fontSans,
                  fontSize: 16.5,
                  fontWeight: 600,
                  color: WL.ink,
                }}
              >
                Unlimited everything
              </span>
            </div>
          </div>

          <div
            style={{
              marginTop: 12,
              display: "inline-flex",
              alignItems: "center",
              gap: 22,
              opacity: ctaIn,
              transform: `translate3d(0, ${(1 - ctaIn) * 14}px, 0)`,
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

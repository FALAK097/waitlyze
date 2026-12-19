import React from "react";

import { RealCaptureFrame, StudioBackdrop } from "./components/Primitives";
import { WL } from "./theme";

/**
 * Hero Video Poster Frame (1920x1080)
 * Multi-surface editorial composition built 100% from real 2x Waitlyze product captures:
 *  - Left depth surface: Form & Survey Insights (still_06_form_insights.png)
 *  - Right depth surface: Live Waitlist Confirmation & Referrals (still_05_waitlist_confirmed.png)
 *  - Center hero surface: Visual Studio Builder (still_poster_builder.png) pinned bottom bleed
 */
export const PosterFrame: React.FC = () => {
  return (
    <StudioBackdrop tone="clean">
      {/* Left depth layer: Form & Survey Insights */}
      <div
        style={{
          position: "absolute",
          left: -120,
          top: 170,
          opacity: 0.94,
          zIndex: 10,
        }}
      >
        <RealCaptureFrame
          src="still_06_form_insights.png"
          width={920}
          height={910}
          scale={1.06}
          originX="40%"
          originY="12%"
          bottomBleed
          shadow={WL.shadowCard}
        />
      </div>

      {/* Right depth layer: Live Waitlist Confirmation & Referral Loop */}
      <div
        style={{
          position: "absolute",
          right: -110,
          top: 170,
          opacity: 0.94,
          zIndex: 10,
        }}
      >
        <RealCaptureFrame
          src="still_05_waitlist_confirmed.png"
          width={920}
          height={910}
          scale={1.12}
          originX="78%"
          originY="24%"
          bottomBleed
          shadow={WL.shadowCard}
        />
      </div>

      {/* Center Hero Surface: Clean Visual Form & Page Studio */}
      <div
        style={{
          position: "absolute",
          left: 260,
          right: 260,
          top: 68,
          bottom: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 25,
        }}
      >
        <RealCaptureFrame
          src="still_poster_builder.png"
          width={1400}
          height={1012}
          scale={1.02}
          originX="50%"
          originY="14%"
          bottomBleed
          shadow={WL.shadowHero}
        />
      </div>
    </StudioBackdrop>
  );
};

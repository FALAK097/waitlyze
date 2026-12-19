import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, staticFile } from "remotion";

import { WL } from "../theme";

/**
 * Quiet editorial studio canvas with subtle organic radial light.
 */
export const StudioBackdrop: React.FC<{
  tone?: "warm" | "clean" | "dark";
  children: React.ReactNode;
}> = ({ tone = "clean", children }) => {
  const bg =
    tone === "dark" ? WL.stageDark : tone === "warm" ? WL.stageWarm : WL.stageClean;

  const ambient =
    tone === "dark"
      ? "radial-gradient(1150px 720px at 50% 42%, rgba(198, 254, 30, 0.065) 0%, rgba(25, 102, 64, 0.045) 45%, rgba(13, 21, 18, 0) 100%)"
      : tone === "warm"
        ? "radial-gradient(1200px 760px at 50% 35%, rgba(255, 255, 255, 0.72) 0%, rgba(244, 243, 238, 0) 70%)"
        : "radial-gradient(1300px 800px at 50% 38%, rgba(255, 255, 255, 0.88) 0%, rgba(198, 254, 30, 0.04) 55%, rgba(245, 246, 243, 0) 100%)";

  return (
    <AbsoluteFill style={{ backgroundColor: bg, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: ambient,
          pointerEvents: "none",
        }}
      />
      {children}
    </AbsoluteFill>
  );
};

/**
 * Exact Waitlyze Mark matching src/components/landing/wordmark.jsx
 */
export const WaitlyzeMark: React.FC<{
  scale?: number;
  barProgress?: [number, number, number];
  dark?: boolean;
}> = ({ scale = 1, barProgress = [1, 1, 1], dark = false }) => {
  const unit = 4 * scale;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        height: 7 * unit,
        transform: "skewX(-12deg)",
        gap: Math.max(2, Math.round(0.65 * unit)),
      }}
    >
      {[4, 6, 5].map((hUnits, idx) => {
        const p = barProgress[idx] ?? 1;
        return (
          <i
            key={idx}
            style={{
              display: "block",
              width: Math.max(3, Math.round(1.12 * unit)),
              height: hUnits * unit * p,
              borderRadius: Math.max(2, Math.round(0.32 * unit)),
              backgroundColor: WL.lime,
              opacity: p > 0.02 ? 1 : 0,
              boxShadow: dark ? "0 0 18px rgba(198,254,30,0.22)" : "none",
            }}
          />
        );
      })}
    </span>
  );
};

export const WaitlyzeWordmark: React.FC<{
  size?: number;
  barProgress?: [number, number, number];
  wordOpacity?: number;
  dotScale?: number;
  dark?: boolean;
}> = ({
  size = 76,
  barProgress = [1, 1, 1],
  wordOpacity = 1,
  dotScale = 1,
  dark = false,
}) => {
  const markScale = size / 32;
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        fontFamily: WL.fontDisplay,
        fontSize: size,
        fontWeight: 700,
        letterSpacing: "-0.045em",
        lineHeight: 1,
        color: dark ? "#FFFFFF" : WL.ink,
      }}
    >
      <span style={{ marginRight: Math.round(size * 0.28), display: "inline-flex" }}>
        <WaitlyzeMark scale={markScale} barProgress={barProgress} dark={dark} />
      </span>
      <span
        style={{
          opacity: wordOpacity,
          transform: `translate3d(0, ${(1 - wordOpacity) * 10}px, 0)`,
          display: "inline-block",
        }}
      >
        waitlyze
      </span>
      <span
        style={{
          color: dark ? WL.lime : WL.forest,
          display: "inline-block",
          opacity: dotScale,
          transform: `scale(${0.4 + 0.6 * dotScale})`,
          transformOrigin: "bottom left",
        }}
      >
        .
      </span>
    </div>
  );
};

/**
 * Editorial frame for 2x retina REAL Waitlyze product captures (video/public/captures-v2/).
 * Uses pure hairline outline (rgba(0,0,0,0.08)) and layered shadow for clean modern depth.
 */
export const RealCaptureFrame: React.FC<{
  src: string;
  width: number;
  height: number;
  scale?: number;
  originX?: string;
  originY?: string;
  panX?: number;
  panY?: number;
  shadow?: string;
  bottomBleed?: boolean;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({
  src,
  width,
  height,
  scale = 1,
  originX = "50%",
  originY = "0%",
  panX = 0,
  panY = 0,
  shadow = WL.shadowHero,
  bottomBleed = false,
  style,
  children,
}) => (
  <div
    style={{
      width,
      height,
      borderRadius: bottomBleed
        ? `${WL.radiusWindow}px ${WL.radiusWindow}px 0 0`
        : WL.radiusWindow,
      border: "1px solid rgba(0, 0, 0, 0.08)",
      borderBottom: bottomBleed ? "none" : "1px solid rgba(0, 0, 0, 0.08)",
      backgroundColor: WL.white,
      boxShadow: shadow,
      overflow: "hidden",
      position: "relative",
      ...style,
    }}
  >
    <Img
      src={staticFile(`captures-v2/${src}`)}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        objectPosition: "top center",
        display: "block",
        transformOrigin: `${originX} ${originY}`,
        transform: `translate3d(${panX.toFixed(1)}px, ${panY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`,
      }}
    />
    {children}
  </div>
);

/**
 * Editorial stage for REAL 60fps Waitlyze live video recordings (video/public/captures-v2/*.mp4).
 * Uses pure hairline outline (rgba(0,0,0,0.08)) and layered shadow with focal zoom & pan.
 */
export const RealVideoStage: React.FC<{
  src: string;
  width: number;
  height: number;
  playbackRate?: number;
  startFrom?: number;
  scale?: number;
  originX?: string;
  originY?: string;
  panX?: number;
  panY?: number;
  shadow?: string;
  bottomBleed?: boolean;
  objectPosition?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({
  src,
  width,
  height,
  playbackRate = 1,
  startFrom = 0,
  scale = 1,
  originX = "50%",
  originY = "0%",
  panX = 0,
  panY = 0,
  shadow = WL.shadowHero,
  bottomBleed = false,
  objectPosition = "top center",
  style,
  children,
}) => (
  <div
    style={{
      width,
      height,
      borderRadius: bottomBleed
        ? `${WL.radiusWindow}px ${WL.radiusWindow}px 0 0`
        : WL.radiusWindow,
      border: "1px solid rgba(0, 0, 0, 0.08)",
      borderBottom: bottomBleed ? "none" : "1px solid rgba(0, 0, 0, 0.08)",
      backgroundColor: WL.white,
      boxShadow: shadow,
      overflow: "hidden",
      position: "relative",
      ...style,
    }}
  >
    <OffthreadVideo
      src={staticFile(`captures-v2/${src}`)}
      muted
      playbackRate={playbackRate}
      startFrom={startFrom}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        objectPosition,
        display: "block",
        transformOrigin: `${originX} ${originY}`,
        transform: `translate3d(${panX.toFixed(1)}px, ${panY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`,
      }}
    />
    {children}
  </div>
);

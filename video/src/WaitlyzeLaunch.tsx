import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";

import { easeRange, travelEasing } from "./motion/easing";
import { Scene01Pain } from "./scenes/Scene01Pain";
import { Scene02MeetWaitlyze } from "./scenes/Scene02MeetWaitlyze";
import { Scene03AiBuilder } from "./scenes/Scene03AiBuilder";
import { Scene04FormsLogicPay } from "./scenes/Scene04FormsLogicPay";
import { Scene05WaitlistFraud } from "./scenes/Scene05WaitlistFraud";
import { Scene06InsightsAudiences } from "./scenes/Scene06InsightsAudiences";
import { Scene07PublishConnect } from "./scenes/Scene07PublishConnect";
import { Scene08PayoffOutro } from "./scenes/Scene08PayoffOutro";
import { WL } from "./theme";
import voManifest from "./vo-manifest.json";

export const FPS = 60;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const TOTAL_FRAMES = Math.round(voManifest.totalDuration * FPS);

const SCENE_COMPONENTS: Record<
  string,
  React.FC<{ localSec: number; fps: number }>
> = {
  "01_pain_tax": Scene01Pain,
  "02_meet_waitlyze": Scene02MeetWaitlyze,
  "03_ai_builder": Scene03AiBuilder,
  "04_forms_logic_pay": Scene04FormsLogicPay,
  "05_waitlist_fraud": Scene05WaitlistFraud,
  "06_insights_audiences": Scene06InsightsAudiences,
  "07_publish_connect": Scene07PublishConnect,
  "08_payoff_outro": Scene08PayoffOutro,
};

interface AlignedToken {
  tok: string;
  start: number;
  end: number;
}

function buildPhraseChunks(tokens: AlignedToken[], maxWords = 8): AlignedToken[][] {
  const sentences: AlignedToken[][] = [];
  let buf: AlignedToken[] = [];

  for (const item of tokens) {
    buf.push(item);
    if (/[.?!—]$/.test(item.tok)) {
      sentences.push(buf);
      buf = [];
    }
  }
  if (buf.length > 0) sentences.push(buf);

  const chunks: AlignedToken[][] = [];
  for (const sent of sentences) {
    if (sent.length <= maxWords) {
      chunks.push(sent);
      continue;
    }
    const lineCount = Math.ceil(sent.length / maxWords);
    const perLine = Math.ceil(sent.length / lineCount);
    for (let i = 0; i < sent.length; i += perLine) {
      chunks.push(sent.slice(i, i + perLine));
    }
  }
  return chunks;
}

const LiveCaptionsOverlay: React.FC<{
  currentSec: number;
  activeSeg: (typeof voManifest.segments)[number];
  isDarkStage: boolean;
}> = ({ currentSec, activeSeg, isDarkStage }) => {
  const rawTokens = activeSeg.text.split(/\s+/);
  let ptr = 0;
  const alignedTokens: AlignedToken[] = rawTokens.map((tok) => {
    const isPurePunct = /^[^\w]+$/.test(tok);
    const w = isPurePunct
      ? activeSeg.words[Math.max(0, ptr - 1)]
      : activeSeg.words[Math.min(ptr++, activeSeg.words.length - 1)];
    return {
      tok,
      start: w ? w.start : activeSeg.voStart,
      end: w ? w.end : activeSeg.voEnd,
    };
  });

  const chunks = buildPhraseChunks(alignedTokens, 8);

  const activeChunk =
    chunks.find((_, idx) => {
      const nextChunk = chunks[idx + 1];
      if (!nextChunk) return true;
      return currentSec < nextChunk[0].start - 0.04;
    }) || chunks[chunks.length - 1];

  const fadeIn = easeRange(currentSec, activeSeg.voStart - 0.14, activeSeg.voStart + 0.04, 0, 1, travelEasing);
  const fadeOut = easeRange(currentSec, activeSeg.voEnd + 0.25, activeSeg.voEnd + 0.52, 1, 0, travelEasing);
  const opacity = Math.min(fadeIn, fadeOut);

  if (opacity <= 0.01) return null;

  const featherBg = isDarkStage
    ? "linear-gradient(180deg, rgba(13,21,18,0) 0%, rgba(13,21,18,0.82) 54%, rgba(13,21,18,0.96) 100%)"
    : "linear-gradient(180deg, rgba(245,246,243,0) 0%, rgba(245,246,243,0.86) 52%, rgba(245,246,243,0.98) 100%)";

  const strokeColor = isDarkStage ? "rgba(13, 21, 18, 0.96)" : "rgba(245, 246, 243, 0.98)";
  const shadowColor = isDarkStage ? "rgba(13, 21, 18, 0.9)" : "rgba(255, 255, 255, 0.96)";

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity, zIndex: 90 }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 92,
          background: featherBg,
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 24,
          left: 96,
          right: 96,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "nowrap",
            alignItems: "center",
            justifyContent: "center",
            gap: "0 10px",
            textAlign: "center",
          }}
        >
          {activeChunk.map((item, idx) => {
            const isSpoken = currentSec >= item.start - 0.03;
            const isCurrent =
              currentSec >= item.start - 0.04 && currentSec <= item.end + 0.14;

            const color = isDarkStage
              ? isCurrent
                ? WL.lime
                : isSpoken
                  ? "#FFFFFF"
                  : "rgba(255, 255, 255, 0.45)"
              : isCurrent
                ? WL.forest
                : isSpoken
                  ? WL.ink
                  : WL.textMuted;

            return (
              <span
                key={`${item.tok}-${idx}`}
                style={{
                  fontFamily: WL.fontDisplay,
                  fontSize: 27,
                  fontWeight: isCurrent ? 800 : 700,
                  letterSpacing: "-0.025em",
                  color,
                  WebkitTextStroke: `5.5px ${strokeColor}`,
                  paintOrder: "stroke fill",
                  textShadow: `0 2px 10px ${shadowColor}`,
                  whiteSpace: "nowrap",
                }}
              >
                {item.tok}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const SceneSlot: React.FC<{
  segId: string;
  isFirst: boolean;
  isLast: boolean;
  isHardCutBefore: boolean;
  isHardCutAfter: boolean;
  durationInFrames: number;
}> = ({ segId, isFirst, isLast, isHardCutBefore, isHardCutAfter, durationInFrames }) => {
  const localFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localSec = localFrame / fps;
  const remainingFrames = Math.max(0, durationInFrames - localFrame);

  const fadeIn =
    isFirst || isHardCutBefore ? 1 : easeRange(localFrame, 0, 12, 0, 1, travelEasing);
  const fadeOut =
    isLast || isHardCutAfter ? 1 : easeRange(remainingFrames, 0, 12, 0, 1, travelEasing);

  const SceneComponent = SCENE_COMPONENTS[segId] ?? Scene08PayoffOutro;

  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut) }}>
      <SceneComponent localSec={localSec} fps={fps} />
    </AbsoluteFill>
  );
};

export const WaitlyzeLaunch: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const segments = voManifest.segments;
  const segIndex = segments.findIndex(
    (s) => currentSec >= s.sceneStart && currentSec < s.sceneEnd,
  );
  const resolvedIndex = segIndex === -1 ? segments.length - 1 : segIndex;
  const activeSeg = segments[resolvedIndex];
  const isDarkStage = activeSeg.id === "01_pain_tax";

  return (
    <AbsoluteFill style={{ backgroundColor: WL.stageClean, overflow: "hidden" }}>
      {segments.map((seg, idx) => {
        const nextSeg = segments[idx + 1];
        const from = Math.round(seg.sceneStart * FPS);
        const end = nextSeg ? Math.round(nextSeg.sceneStart * FPS) : TOTAL_FRAMES;
        const durationInFrames = Math.max(1, end - from);

        return (
          <Sequence key={seg.id} from={from} durationInFrames={durationInFrames}>
            <SceneSlot
              segId={seg.id}
              isFirst={idx === 0}
              isLast={idx === segments.length - 1}
              isHardCutBefore={seg.id === "02_meet_waitlyze"}
              isHardCutAfter={Boolean(nextSeg && nextSeg.id === "02_meet_waitlyze")}
              durationInFrames={durationInFrames}
            />
          </Sequence>
        );
      })}
      <LiveCaptionsOverlay
        currentSec={currentSec}
        activeSeg={activeSeg}
        isDarkStage={isDarkStage}
      />
    </AbsoluteFill>
  );
};

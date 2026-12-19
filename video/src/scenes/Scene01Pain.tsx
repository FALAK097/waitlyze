import React from "react";
import { Img, staticFile } from "remotion";

import { StudioBackdrop } from "../components/Primitives";
import { arrivalEasing, easeRange, travelEasing } from "../motion/easing";
import { WL } from "../theme";

/**
 * Scene 01 — Cold Open: The Audience Tax & Frankenstack (0.00s -> 11.05s)
 * Minimal dark editorial stage with clean glass surfaces, layered shadows,
 * balanced symmetric staggers, and zero decorative eyebrows or warning pills.
 */
export const Scene01Pain: React.FC<{ localSec: number; fps: number }> = ({ localSec, fps }) => {
  const f = localSec * fps;

  // Beat 1: All 4 tool cards settle quickly and symmetrically (100-130ms apart)
  const headIn = easeRange(f, 8, 28, 0, 1, arrivalEasing);
  const c1 = easeRange(f, 12, 32, 0, 1, arrivalEasing);
  const c2 = easeRange(f, 20, 40, 0, 1, arrivalEasing);
  const c3 = easeRange(f, 28, 48, 0, 1, arrivalEasing);
  const c4 = easeRange(f, 36, 56, 0, 1, arrivalEasing);

  // Beat 2 transition when a viral post hits (~4.3s)
  const wallPhase = easeRange(f, 258, 288, 0, 1, travelEasing);
  const lockCard = easeRange(f, 300, 328, 0, 1, arrivalEasing);
  const floodCard = easeRange(f, 314, 342, 0, 1, arrivalEasing);

  // Subtle compress at cut into clean Scene 02
  const endDip = easeRange(f, 636, 660, 1, 0, travelEasing);

  const toolCards = [
    {
      icon: "icons/mailchimp.png",
      role: "Waitlist & emails",
      cost: "$45 / mo",
      note: "Separate list",
      p: c1,
    },
    {
      icon: "icons/typeform.svg",
      role: "Conversational forms",
      cost: "$59 / mo",
      note: "Response cap",
      p: c2,
    },
    {
      icon: "icons/jotform.png",
      role: "Intake & surveys",
      cost: "$39 / mo",
      note: "Extra seats",
      p: c3,
    },
    {
      icon: "icons/zapier.png",
      role: "Glue & exports",
      cost: "$29 / mo",
      note: "Manual syncs",
      p: c4,
    },
  ];

  const wallCards = [
    {
      title: "This form is closed.",
      body: "Upgrade your plan to keep collecting new submissions.",
      p: lockCard,
    },
    {
      title: "Burner accounts took the top spots.",
      body: "Real customers wait in line while bots game your referral links.",
      p: floodCard,
    },
  ];

  return (
    <StudioBackdrop tone="dark">
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "0 120px 64px",
          opacity: endDip,
        }}
      >
        {/* Part A: Multi-tool stack */}
        {wallPhase < 0.99 && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              paddingBottom: 60,
              opacity: 1 - wallPhase,
              transform: `translate3d(0, ${-wallPhase * 32}px, 0) scale(${(1 - wallPhase * 0.03).toFixed(4)})`,
            }}
          >
            <div
              style={{
                fontFamily: WL.fontDisplay,
                fontSize: 54,
                fontWeight: 700,
                letterSpacing: "-0.04em",
                color: "#FFFFFF",
                marginBottom: 42,
                textAlign: "center",
                opacity: headIn,
                transform: `translate3d(0, ${(1 - headIn) * 18}px, 0)`,
              }}
            >
              Four subscriptions just to talk to your audience.
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 290px)",
                gap: 20,
              }}
            >
              {toolCards.map((item) => (
                <div
                  key={item.role}
                  style={{
                    opacity: item.p,
                    transform: `translate3d(0, ${(1 - item.p) * 20}px, 0)`,
                    padding: "24px 24px 22px",
                    borderRadius: 16,
                    backgroundColor: "rgba(255, 255, 255, 0.05)",
                    border: "1px solid rgba(255, 255, 255, 0.08)",
                    boxShadow: "0 18px 40px -24px rgba(0, 0, 0, 0.55)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 18,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 11,
                        backgroundColor: "#FFFFFF",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 8,
                      }}
                    >
                      <Img
                        src={staticFile(item.icon)}
                        style={{ width: "100%", height: "100%", objectFit: "contain" }}
                      />
                    </div>
                    <span
                      style={{
                        fontFamily: WL.fontMono,
                        fontSize: 15,
                        fontWeight: 600,
                        color: "rgba(255, 255, 255, 0.76)",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {item.cost}
                    </span>
                  </div>

                  <div>
                    <div
                      style={{
                        fontFamily: WL.fontDisplay,
                        fontSize: 19,
                        fontWeight: 700,
                        color: "#FFFFFF",
                        marginBottom: 4,
                      }}
                    >
                      {item.role}
                    </div>
                    <div
                      style={{
                        fontFamily: WL.fontSans,
                        fontSize: 14.5,
                        color: "rgba(255, 255, 255, 0.56)",
                      }}
                    >
                      {item.note}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Part B: Clean paired breakdown when a viral post hits */}
        {wallPhase > 0.01 && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              paddingBottom: 56,
              opacity: wallPhase,
              gap: 36,
            }}
          >
            <div
              style={{
                fontFamily: WL.fontDisplay,
                fontSize: 58,
                fontWeight: 700,
                letterSpacing: "-0.04em",
                color: "#FFFFFF",
                textAlign: "center",
                transform: `translate3d(0, ${(1 - wallPhase) * 18}px, 0)`,
              }}
            >
              Then one post takes off.
            </div>

            <div style={{ display: "flex", gap: 24 }}>
              {wallCards.map((card) => (
                <div
                  key={card.title}
                  style={{
                    width: 520,
                    padding: "32px 34px",
                    borderRadius: 18,
                    backgroundColor: "rgba(255, 255, 255, 0.055)",
                    border: "1px solid rgba(255, 255, 255, 0.09)",
                    boxShadow: "0 24px 48px -28px rgba(0, 0, 0, 0.6)",
                    opacity: card.p,
                    transform: `translate3d(0, ${(1 - card.p) * 18}px, 0)`,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      fontFamily: WL.fontDisplay,
                      fontSize: 30,
                      fontWeight: 700,
                      letterSpacing: "-0.03em",
                      color: "#FFFFFF",
                      lineHeight: 1.2,
                    }}
                  >
                    {card.title}
                  </div>
                  <div
                    style={{
                      fontFamily: WL.fontSans,
                      fontSize: 17,
                      color: "rgba(255, 255, 255, 0.68)",
                      lineHeight: 1.48,
                    }}
                  >
                    {card.body}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </StudioBackdrop>
  );
};

import React from "react";
import { Img, staticFile } from "remotion";

import { StudioBackdrop } from "../components/Primitives";
import { arrivalEasing, easeRange, travelEasing } from "../motion/easing";
import { WL } from "../theme";

/**
 * Scene 01 — Cold Open: The Audience Tax & Frankenstack (0.00s -> 11.05s)
 * Pure dark editorial stage with authentic existing tool icons (video/public/icons/)
 * and bold kinetic typography highlighting real user pain points — zero jargon, zero fake Waitlyze UI.
 */
export const Scene01Pain: React.FC<{ localSec: number; fps: number }> = ({ localSec, fps }) => {
  const f = localSec * fps;

  // Beat 1: Tool stack cards arrive with VO ("One tool for your waitlist. Another for forms and surveys.")
  const c1 = easeRange(f, 12, 36, 0, 1, arrivalEasing);
  const c2 = easeRange(f, 52, 78, 0, 1, arrivalEasing);
  const c3 = easeRange(f, 134, 160, 0, 1, arrivalEasing);
  const c4 = easeRange(f, 168, 194, 0, 1, arrivalEasing);

  // Stack shifts slightly up/fades back when the viral wall hits at 4.40s ("Then a post takes off —")
  const wallPhase = easeRange(f, 264, 294, 0, 1, travelEasing);

  // Beat 2: Paywall lock at 6.06s ("and your form locks at a hundred responses")
  const lockCard = easeRange(f, 340, 368, 0, 1, arrivalEasing);

  // Beat 3: Fake signups flood ("while fake signups flood your list.")
  const floodCard = easeRange(f, 456, 488, 0, 1, arrivalEasing);

  // Subtle fade/compress right at end for sharp cut to alabaster Scene 02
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
      note: "Broken syncs",
      p: c4,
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
          padding: "0 120px 72px",
          opacity: endDip,
        }}
      >
        {/* Part A: The duct-taped multi-tool stack */}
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
              transform: `translate3d(0, ${-wallPhase * 34}px, 0) scale(${(1 - wallPhase * 0.04).toFixed(4)})`,
            }}
          >
            <div
              style={{
                fontFamily: WL.fontMono,
                fontSize: 13.5,
                fontWeight: 600,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "rgba(198, 254, 30, 0.85)",
                marginBottom: 18,
                opacity: c1,
              }}
            >
              EVERY LAUNCH STARTS THE SAME WAY
            </div>
            <div
              style={{
                fontFamily: WL.fontDisplay,
                fontSize: 54,
                fontWeight: 700,
                letterSpacing: "-0.04em",
                color: "#FFFFFF",
                marginBottom: 42,
                textAlign: "center",
                opacity: c1,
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
                    transform: `translate3d(0, ${(1 - item.p) * 26}px, 0)`,
                    padding: "24px 24px 22px",
                    borderRadius: 16,
                    backgroundColor: "rgba(255, 255, 255, 0.045)",
                    border: "1px solid rgba(255, 255, 255, 0.11)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 18,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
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
                        fontWeight: 700,
                        color: "rgba(255, 255, 255, 0.72)",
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

        {/* Part B: The two walls that break a viral post */}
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
              gap: 32,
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
                transform: `translate3d(0, ${(1 - wallPhase) * 20}px, 0)`,
              }}
            >
              Then one post takes off.
            </div>

            <div style={{ display: "flex", gap: 28 }}>
              {/* Wall 1: Form locked at 100 responses */}
              <div
                style={{
                  width: 540,
                  padding: "34px 36px",
                  borderRadius: 18,
                  backgroundColor: "rgba(229, 57, 77, 0.09)",
                  border: "1px solid rgba(229, 57, 77, 0.34)",
                  opacity: lockCard,
                  transform: `translate3d(0, ${(1 - lockCard) * 24}px, 0)`,
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span
                    style={{
                      fontFamily: WL.fontMono,
                      fontSize: 13,
                      fontWeight: 700,
                      letterSpacing: "0.08em",
                      color: "#FCA5A5",
                      textTransform: "uppercase",
                    }}
                  >
                    RESPONSE LIMIT REACHED
                  </span>
                  <span
                    style={{
                      padding: "4px 11px",
                      borderRadius: 999,
                      backgroundColor: "rgba(229, 57, 77, 0.22)",
                      color: "#FECACA",
                      fontFamily: WL.fontMono,
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  >
                    100 / 100
                  </span>
                </div>
                <div
                  style={{
                    fontFamily: WL.fontDisplay,
                    fontSize: 32,
                    fontWeight: 700,
                    letterSpacing: "-0.03em",
                    color: "#FFFFFF",
                  }}
                >
                  This form is closed.
                </div>
                <div
                  style={{
                    fontFamily: WL.fontSans,
                    fontSize: 17,
                    color: "rgba(255, 255, 255, 0.68)",
                    lineHeight: 1.45,
                  }}
                >
                  Upgrade your plan to keep collecting new submissions.
                </div>
              </div>

              {/* Wall 2: Fake signups flood your list */}
              <div
                style={{
                  width: 540,
                  padding: "34px 36px",
                  borderRadius: 18,
                  backgroundColor: "rgba(245, 158, 11, 0.08)",
                  border: "1px solid rgba(245, 158, 11, 0.32)",
                  opacity: floodCard,
                  transform: `translate3d(0, ${(1 - floodCard) * 24}px, 0)`,
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span
                    style={{
                      fontFamily: WL.fontMono,
                      fontSize: 13,
                      fontWeight: 700,
                      letterSpacing: "0.08em",
                      color: "#FCD34D",
                      textTransform: "uppercase",
                    }}
                  >
                    WAITLIST INTEGRITY
                  </span>
                  <span
                    style={{
                      padding: "4px 11px",
                      borderRadius: 999,
                      backgroundColor: "rgba(245, 158, 11, 0.2)",
                      color: "#FDE68A",
                      fontFamily: WL.fontMono,
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  >
                    187 FAKE
                  </span>
                </div>
                <div
                  style={{
                    fontFamily: WL.fontDisplay,
                    fontSize: 32,
                    fontWeight: 700,
                    letterSpacing: "-0.03em",
                    color: "#FFFFFF",
                  }}
                >
                  Burner accounts took the top spots.
                </div>
                <div
                  style={{
                    fontFamily: WL.fontSans,
                    fontSize: 17,
                    color: "rgba(255, 255, 255, 0.68)",
                    lineHeight: 1.45,
                  }}
                >
                  Real customers wait in line while bots game your referral links.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudioBackdrop>
  );
};

/**
 * Heuristic grader estimating expected form completion rate and friction fixes
 * based on question count, UX mode, mobile share, logic branching, and partial recovery.
 */
export const DEFAULT_CONVERSION_INPUTS = Object.freeze({
  questionCount: 8,
  presentationMode: "conversational",
  requireEmailEarly: false,
  hasConditionalLogic: true,
  hasPartialCapture: true,
  mobileSharePct: 55,
});

export function gradeFormConversion(rawInputs = {}) {
  const questionCount = Math.max(1, Math.min(60, Number(rawInputs.questionCount ?? 8)));
  const presentationMode = ["conversational", "multistep", "classic"].includes(
    rawInputs.presentationMode,
  )
    ? rawInputs.presentationMode
    : "conversational";
  const requireEmailEarly = Boolean(rawInputs.requireEmailEarly);
  const hasConditionalLogic = Boolean(rawInputs.hasConditionalLogic);
  const hasPartialCapture = Boolean(rawInputs.hasPartialCapture);
  const mobileSharePct = Math.max(0, Math.min(100, Number(rawInputs.mobileSharePct ?? 55)));

  let score = 88;
  const recommendations = [];

  if (questionCount > 15) {
    score -= Math.min(28, (questionCount - 12) * 1.5);
    recommendations.push(
      "Split or trim questions past 12 items—or hide optional branches with conditional logic.",
    );
  } else if (questionCount > 8) {
    score -= (questionCount - 8) * 1.5;
  }

  if (presentationMode === "classic" && questionCount > 5) {
    score -= 14;
    recommendations.push(
      "Switch multi-question forms to Conversational (one-question-at-a-time) or Multi-step mode to reduce scrolling fatigue.",
    );
  } else if (presentationMode === "conversational") {
    score += 5;
  }

  if (requireEmailEarly && questionCount >= 5) {
    score -= 8;
    recommendations.push(
      "Ask easy multiple-choice or rating questions first and collect email on the final step to increase completion.",
    );
  }

  if (hasConditionalLogic && questionCount >= 6) {
    score += 6;
  } else if (questionCount >= 6) {
    recommendations.push(
      "Enable Conditional Logic rules to skip follow-up fields respondents do not need to see.",
    );
  }

  if (hasPartialCapture) {
    score += 4;
  } else if (questionCount >= 6) {
    recommendations.push(
      "Enable Partial Submission draft saving so started respondents are captured even if they drop off.",
    );
  }

  if (mobileSharePct > 60 && presentationMode === "classic" && questionCount > 4) {
    score -= 6;
    recommendations.push(
      "Your traffic is mobile-heavy: larger tap targets (star/NPS cards) and conversational mode convert significantly better than dense vertical forms.",
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      "Your form structure follows low-friction best practices: focused length, progressive momentum, and conditional relevance.",
    );
  }

  const finalScore = Math.round(Math.max(18, Math.min(99, score)));
  const letterGrade =
    finalScore >= 90
      ? "A"
      : finalScore >= 80
        ? "B"
        : finalScore >= 68
          ? "C"
          : finalScore >= 55
            ? "D"
            : "F";
  const estCompletionPct = Math.round(Math.max(15, Math.min(84, finalScore * 0.78)));

  return {
    score: finalScore,
    letterGrade,
    estCompletionPct,
    questionCount,
    presentationMode,
    recommendations,
  };
}

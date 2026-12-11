/**
 * Deterministic Net Promoter Score (NPS) calculator with standard segment percentages
 * and 95% approximate confidence interval margin of error.
 */
export const DEFAULT_NPS_INPUTS = Object.freeze({
  promoters: 64,
  passives: 22,
  detractors: 14,
});

export function calculateNps(rawInputs = {}) {
  const promoters = Math.max(0, Math.round(Number(rawInputs.promoters ?? 64)));
  const passives = Math.max(0, Math.round(Number(rawInputs.passives ?? 22)));
  const detractors = Math.max(0, Math.round(Number(rawInputs.detractors ?? 14)));
  const total = promoters + passives + detractors;

  if (total === 0) {
    return {
      total: 0,
      nps: 0,
      promoterPct: 0,
      passivePct: 0,
      detractorPct: 0,
      marginOfError: 0,
      lowBound: 0,
      highBound: 0,
      band: "Need responses",
    };
  }

  const pProb = promoters / total;
  const dProb = detractors / total;
  const rawNps = (pProb - dProb) * 100;
  const nps = Math.round(rawNps);

  // Variance of NPS random variable taking +1 (promoter), 0 (passive), -1 (detractor)
  const variance = pProb + dProb - Math.pow(pProb - dProb, 2);
  const stdErr = Math.sqrt(Math.max(0, variance) / total) * 100;
  const marginOfError = Math.round(1.96 * stdErr * 10) / 10;

  let band = "Needs attention (< 0)";
  if (nps >= 70) band = "World-class (70+)";
  else if (nps >= 50) band = "Excellent (50–69)";
  else if (nps >= 30) band = "Strong (30–49)";
  else if (nps >= 0) band = "Positive baseline (0–29)";

  return {
    total,
    nps,
    promoterPct: Math.round(pProb * 1000) / 10,
    passivePct: Math.round((passives / total) * 1000) / 10,
    detractorPct: Math.round(dProb * 1000) / 10,
    marginOfError,
    lowBound: Math.max(-100, Math.round(rawNps - marginOfError)),
    highBound: Math.min(100, Math.round(rawNps + marginOfError)),
    band,
  };
}

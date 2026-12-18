/**
 * Deterministic monthly and annual cost comparison across Waitlyze, Typeform,
 * Jotform, Fillout, and Tally based on response volume and workflow features.
 */
export const DEFAULT_FORM_COST_INPUTS = Object.freeze({
  monthlyResponses: 2500,
  teamSeats: 3,
  customDomain: true,
  partialSubmissions: true,
});

function pickTier(table, volume) {
  for (const tier of table) {
    if (tier.limit == null || volume <= tier.limit) return tier;
  }
  return table[table.length - 1];
}

export function calculateFormCosts(rawInputs = {}) {
  const monthlyResponses = Math.max(
    10,
    Math.min(250000, Number(rawInputs.monthlyResponses ?? 2500)),
  );
  const teamSeats = Math.max(1, Math.min(25, Number(rawInputs.teamSeats ?? 3)));
  const customDomain = Boolean(rawInputs.customDomain ?? true);
  const partialSubmissions = Boolean(rawInputs.partialSubmissions ?? true);

  const needProWaitlyze =
    monthlyResponses > 500 || teamSeats > 1 || customDomain || partialSubmissions;
  const waitlyzeMonthly = needProWaitlyze ? 15 : 0;
  const waitlyzeAnnualMonthlyEq = needProWaitlyze ? 9.92 : 0;

  const typeformTier = pickTier(
    [
      { limit: 10, name: "Free", monthly: 0 },
      { limit: 100, name: "Basic", monthly: 39 },
      { limit: 1000, name: "Plus", monthly: 79 },
      { limit: 10000, name: "Business", monthly: 129 },
      { limit: null, name: "Growth / Enterprise", monthly: null },
    ],
    monthlyResponses,
  );
  let typeformMonthly = typeformTier.monthly;
  let typeformName = typeformTier.name;
  if (typeformMonthly !== null && (customDomain || teamSeats > 1) && typeformMonthly < 79) {
    typeformMonthly = 79;
    typeformName = "Plus";
  }
  if (typeformMonthly !== null && teamSeats > 3 && typeformMonthly < 129) {
    typeformMonthly = 129;
    typeformName = "Business (5 seats)";
  }

  if (teamSeats > 5) {
    typeformMonthly = null;
    typeformName = "Check seat pricing";
  }

  const jotformTier = pickTier(
    [
      { limit: 100, name: "Starter", monthly: 0 },
      { limit: 1000, name: "Bronze", monthly: 39 },
      { limit: 2500, name: "Silver", monthly: 49 },
      { limit: 10000, name: "Gold", monthly: 129 },
      { limit: null, name: "Enterprise", monthly: null },
    ],
    monthlyResponses,
  );
  const jotformMonthly = customDomain ? null : jotformTier.monthly;
  const jotformName = customDomain ? "Enterprise (custom domain)" : jotformTier.name;

  const filloutTier = pickTier(
    [
      { limit: 1000, name: "Free", monthly: 0 },
      { limit: 2000, name: "Starter", monthly: 19 },
      { limit: 5000, name: "Pro", monthly: 49 },
      { limit: null, name: "Business", monthly: 89 },
    ],
    monthlyResponses,
  );
  const filloutMonthly = customDomain && filloutTier.monthly < 89 ? 89 : filloutTier.monthly;
  const filloutName =
    customDomain && filloutTier.monthly < 89 ? "Business (custom domain)" : filloutTier.name;

  const tallyMonthly = customDomain || partialSubmissions || teamSeats > 1 ? 29 : 0;
  const tallyName = tallyMonthly > 0 ? "Tally Pro" : "Tally Free";

  const vendors = [
    {
      vendor: "Waitlyze",
      plan: needProWaitlyze ? "Pro ($15/mo or $119/yr)" : "Free",
      monthlyUsd: waitlyzeMonthly,
      annualUsd: waitlyzeMonthly * 12,
      annualMonthlyEq: waitlyzeAnnualMonthlyEq,
      note: needProWaitlyze
        ? "Unlimited responses, forms, waitlists, custom domains & teammates"
        : "1 waitlist + 3 forms, 500 visible/mo (unlimited collection)",
    },
    {
      vendor: "Typeform",
      plan: typeformName,
      monthlyUsd: typeformMonthly,
      annualUsd: typeformMonthly === null ? null : typeformMonthly * 12,
      annualMonthlyEq: typeformMonthly,
      note: "Metered monthly response buckets",
    },
    {
      vendor: "Jotform",
      plan: jotformName,
      monthlyUsd: jotformMonthly,
      annualUsd: jotformMonthly === null ? null : jotformMonthly * 12,
      annualMonthlyEq: jotformMonthly,
      note: customDomain ? "Custom domain gated to Enterprise" : "Submission & storage limits",
    },
    {
      vendor: "Fillout",
      plan: filloutName,
      monthlyUsd: filloutMonthly,
      annualUsd: filloutMonthly * 12,
      annualMonthlyEq: filloutMonthly,
      note: customDomain ? "Custom domain gated to $89/mo Business" : "Monthly response caps",
    },
    {
      vendor: "Tally",
      plan: tallyName,
      monthlyUsd: tallyMonthly,
      annualUsd: tallyMonthly * 12,
      annualMonthlyEq: tallyMonthly,
      note: tallyMonthly > 0 ? "Pro required for domains & seats" : "No waitlists/broadcasts",
    },
  ];

  const maxCompetitorAnnual = Math.max(...vendors.slice(1).map((item) => item.annualUsd ?? 0), 0);
  const annualSavingsVsTypeform =
    typeformMonthly === null ? null : Math.max(0, (typeformMonthly - waitlyzeMonthly) * 12);

  return {
    monthlyResponses,
    teamSeats,
    customDomain,
    partialSubmissions,
    visibleFree: Math.min(500, monthlyResponses),
    savedBeyondFree: Math.max(0, monthlyResponses - 500),
    waitlyzeMonthly,
    waitlyzeAnnual: needProWaitlyze ? 119 : 0,
    annualSavingsVsTypeform,
    maxCompetitorAnnual,
    vendors,
  };
}

"use client";

import { useMemo, useState } from "react";

import { ToolHandoffCta } from "@/components/tools/tool-handoff-cta";
import {
  ToolSliderField,
  ToolStatStrip,
  ToolStatTile,
  ToolWorkspace,
} from "@/components/tools/tool-ui";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  calculateFormCosts,
  DEFAULT_FORM_COST_INPUTS,
} from "@/lib/tools/engines/form-cost-calculator.mjs";

export function FormCostWidget() {
  const [monthlyResponses, setMonthlyResponses] = useState(
    DEFAULT_FORM_COST_INPUTS.monthlyResponses,
  );
  const [teamSeats, setTeamSeats] = useState(DEFAULT_FORM_COST_INPUTS.teamSeats);
  const [customDomain, setCustomDomain] = useState(DEFAULT_FORM_COST_INPUTS.customDomain);
  const [partialSubmissions, setPartialSubmissions] = useState(
    DEFAULT_FORM_COST_INPUTS.partialSubmissions,
  );

  const result = useMemo(
    () =>
      calculateFormCosts({
        monthlyResponses,
        teamSeats,
        customDomain,
        partialSubmissions,
      }),
    [monthlyResponses, teamSeats, customDomain, partialSubmissions],
  );

  return (
    <ToolWorkspace>
      <div className="grid gap-5 rounded-xl border border-product-border-subtle bg-product-bg-surface p-5 sm:p-6">
        <ToolSliderField
          label="Monthly form submissions"
          min={100}
          max={25000}
          step={100}
          value={monthlyResponses}
          onChange={setMonthlyResponses}
          hint="Waitlyze never cuts off forms even on the Free plan (500 visible/mo; unlimited collected)."
        />
        <ToolSliderField
          label="Team workspace seats"
          min={1}
          max={15}
          step={1}
          value={teamSeats}
          onChange={setTeamSeats}
        />
        <div className="flex flex-wrap gap-6 pt-1">
          <Label className="flex items-center gap-2.5 text-caption">
            <Switch checked={customDomain} onCheckedChange={setCustomDomain} />
            Custom domain & remove branding
          </Label>
          <Label className="flex items-center gap-2.5 text-caption">
            <Switch checked={partialSubmissions} onCheckedChange={setPartialSubmissions} />
            Partial submission draft capture
          </Label>
        </div>
      </div>

      <ToolStatStrip>
        <ToolStatTile
          label="Waitlyze monthly cost"
          value={`$${result.waitlyzeMonthly}/mo`}
          hint={result.waitlyzeMonthly === 0 ? "Free forever tier" : "$9.92/mo billed annually"}
          tone="success"
        />
        <ToolStatTile
          label="Waitlyze annual cost"
          value={`$${result.waitlyzeAnnual}/yr`}
          hint="Flat per workspace"
        />
        <ToolStatTile
          label="Savings vs. Typeform"
          value={`$${result.annualSavingsVsTypeform.toLocaleString()}/yr`}
          hint="At your current settings"
          tone="accent"
        />
        <ToolStatTile
          label="Highest vendor bill"
          value={`$${result.maxCompetitorAnnual.toLocaleString()}/yr`}
          hint="Jotform / Typeform / Fillout"
        />
      </ToolStatStrip>

      <div className="overflow-x-auto rounded-xl border border-product-border-subtle bg-product-bg-surface">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-product-border-subtle text-xs text-product-text-secondary uppercase">
              <th className="px-4 py-3 font-semibold">Platform</th>
              <th className="px-4 py-3 font-semibold">Required tier</th>
              <th className="px-4 py-3 font-semibold">Monthly</th>
              <th className="px-4 py-3 font-semibold">Annual total</th>
              <th className="px-4 py-3 font-semibold">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-product-border-subtle">
            {result.vendors.map((row) => (
              <tr
                key={row.vendor}
                className={
                  row.vendor === "Waitlyze" ? "bg-product-accent-solid/15 font-medium" : undefined
                }
              >
                <td className="px-4 py-3 font-semibold">{row.vendor}</td>
                <td className="px-4 py-3">{row.plan}</td>
                <td className="px-4 py-3 tabular-nums">${row.monthlyUsd}/mo</td>
                <td className="px-4 py-3 tabular-nums">${row.annualUsd.toLocaleString()}/yr</td>
                <td className="px-4 py-3 text-xs text-product-text-secondary">{row.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ToolHandoffCta
        toolSlug="form-cost-calculator"
        label="Start building with flat pricing"
        sublabel="1 waitlist + 3 forms free forever; $15/mo or $119/yr unlocks unlimited forms and responses."
        buildBlueprint={() => ({
          templateId: "form-beta-application",
          showReferrals: false,
          summaryBullets: [
            `Modeled monthly volume: ${result.monthlyResponses.toLocaleString()} responses`,
            `Estimated Waitlyze cost: $${result.waitlyzeMonthly}/mo ($${result.waitlyzeAnnual}/yr)`,
          ],
        })}
      />
    </ToolWorkspace>
  );
}

"use client";

import { useMemo, useState } from "react";

import { ToolHandoffCta } from "@/components/tools/tool-handoff-cta";
import {
  ToolSliderField,
  ToolStatStrip,
  ToolStatTile,
  ToolWorkspace,
} from "@/components/tools/tool-ui";
import { calculateNps, DEFAULT_NPS_INPUTS } from "@/lib/tools/engines/nps-calculator.mjs";

export function NpsCalculatorWidget() {
  const [promoters, setPromoters] = useState(DEFAULT_NPS_INPUTS.promoters);
  const [passives, setPassives] = useState(DEFAULT_NPS_INPUTS.passives);
  const [detractors, setDetractors] = useState(DEFAULT_NPS_INPUTS.detractors);

  const result = useMemo(
    () => calculateNps({ promoters, passives, detractors }),
    [promoters, passives, detractors],
  );

  return (
    <ToolWorkspace>
      <div className="grid gap-5 rounded-xl border border-product-border-subtle bg-product-bg-surface p-5 sm:p-6">
        <ToolSliderField
          label="Promoters (ratings 9–10)"
          min={0}
          max={2000}
          step={1}
          value={promoters}
          onChange={setPromoters}
        />
        <ToolSliderField
          label="Passives (ratings 7–8)"
          min={0}
          max={2000}
          step={1}
          value={passives}
          onChange={setPassives}
        />
        <ToolSliderField
          label="Detractors (ratings 0–6)"
          min={0}
          max={2000}
          step={1}
          value={detractors}
          onChange={setDetractors}
        />
      </div>

      <ToolStatStrip>
        <ToolStatTile
          label="Net Promoter Score"
          value={result.nps >= 0 ? `+${result.nps}` : String(result.nps)}
          hint={result.band}
          tone={result.nps >= 30 ? "success" : result.nps >= 0 ? "warning" : "danger"}
        />
        <ToolStatTile
          label="Promoters (9–10)"
          value={`${result.promoterPct}%`}
          hint={`${promoters.toLocaleString()} replies`}
        />
        <ToolStatTile
          label="Detractors (0–6)"
          value={`${result.detractorPct}%`}
          hint={`${detractors.toLocaleString()} replies`}
        />
        <ToolStatTile
          label="95% Confidence Range"
          value={result.total > 0 ? `${result.lowBound} to ${result.highBound}` : "-"}
          hint={`±${result.marginOfError} pts (N=${result.total.toLocaleString()})`}
        />
      </ToolStatStrip>

      {result.total > 0 && (
        <div className="grid gap-2 rounded-xl border border-product-border-subtle bg-product-bg-surface p-5">
          <div className="flex justify-between text-xs font-medium">
            <span>Promoters {result.promoterPct}%</span>
            <span>Passives {result.passivePct}%</span>
            <span>Detractors {result.detractorPct}%</span>
          </div>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-product-bg-inset">
            <div
              className="min-w-0 grow-(--seg) basis-0 bg-emerald-600"
              style={{ "--seg": String(Math.max(0, promoters)) }}
            />
            <div
              className="min-w-0 grow-(--seg) basis-0 bg-amber-400"
              style={{ "--seg": String(Math.max(0, passives)) }}
            />
            <div
              className="min-w-0 grow-(--seg) basis-0 bg-rose-500"
              style={{ "--seg": String(Math.max(0, detractors)) }}
            />
          </div>
        </div>
      )}

      <ToolHandoffCta
        toolSlug="nps-calculator"
        label="Launch an NPS survey in Waitlyze"
        sublabel="Includes native 0–10 NPS fields, live Promoter/Detractor segmentation, and automatic Insights charts."
        buildBlueprint={() => ({
          templateId: "form-nps-feedback",
          showReferrals: false,
          summaryBullets: [
            `Current modeled NPS: ${result.nps >= 0 ? `+${result.nps}` : result.nps} (${result.band})`,
            `Sample size: ${result.total.toLocaleString()} responses`,
          ],
        })}
      />
    </ToolWorkspace>
  );
}

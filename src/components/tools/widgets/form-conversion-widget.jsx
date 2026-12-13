"use client";

import { useMemo, useState } from "react";

import { ToolHandoffCta } from "@/components/tools/tool-handoff-cta";
import {
  ToolSegmentedControl,
  ToolSliderField,
  ToolStatStrip,
  ToolStatTile,
  ToolWorkspace,
} from "@/components/tools/tool-ui";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  DEFAULT_CONVERSION_INPUTS,
  gradeFormConversion,
} from "@/lib/tools/engines/form-conversion-grader.mjs";

export function FormConversionWidget() {
  const [questionCount, setQuestionCount] = useState(DEFAULT_CONVERSION_INPUTS.questionCount);
  const [presentationMode, setPresentationMode] = useState(
    DEFAULT_CONVERSION_INPUTS.presentationMode,
  );
  const [mobileSharePct, setMobileSharePct] = useState(DEFAULT_CONVERSION_INPUTS.mobileSharePct);
  const [requireEmailEarly, setRequireEmailEarly] = useState(
    DEFAULT_CONVERSION_INPUTS.requireEmailEarly,
  );
  const [hasConditionalLogic, setHasConditionalLogic] = useState(
    DEFAULT_CONVERSION_INPUTS.hasConditionalLogic,
  );
  const [hasPartialCapture, setHasPartialCapture] = useState(
    DEFAULT_CONVERSION_INPUTS.hasPartialCapture,
  );

  const result = useMemo(
    () =>
      gradeFormConversion({
        questionCount,
        presentationMode,
        mobileSharePct,
        requireEmailEarly,
        hasConditionalLogic,
        hasPartialCapture,
      }),
    [
      questionCount,
      presentationMode,
      mobileSharePct,
      requireEmailEarly,
      hasConditionalLogic,
      hasPartialCapture,
    ],
  );

  return (
    <ToolWorkspace>
      <div className="grid gap-5 rounded-xl border border-product-border-subtle bg-product-bg-surface p-5 sm:p-6">
        <ToolSegmentedControl
          label="Form layout mode"
          value={presentationMode}
          onChange={setPresentationMode}
          options={[
            { value: "conversational", label: "Conversational (1-by-1)" },
            { value: "multistep", label: "Multi-step" },
            { value: "classic", label: "Classic single page" },
          ]}
        />
        <ToolSliderField
          label="Number of visible questions"
          min={1}
          max={40}
          step={1}
          value={questionCount}
          onChange={setQuestionCount}
        />
        <ToolSliderField
          label="Estimated mobile traffic share"
          min={0}
          max={100}
          step={5}
          suffix="%"
          value={mobileSharePct}
          onChange={setMobileSharePct}
        />
        <div className="flex flex-wrap gap-6 pt-1">
          <Label className="flex items-center gap-2.5 text-caption">
            <Switch checked={hasConditionalLogic} onCheckedChange={setHasConditionalLogic} />
            Uses conditional skip logic
          </Label>
          <Label className="flex items-center gap-2.5 text-caption">
            <Switch checked={hasPartialCapture} onCheckedChange={setHasPartialCapture} />
            Saves partial submissions
          </Label>
          <Label className="flex items-center gap-2.5 text-caption">
            <Switch checked={requireEmailEarly} onCheckedChange={setRequireEmailEarly} />
            Requires email before first question
          </Label>
        </div>
      </div>

      <ToolStatStrip>
        <ToolStatTile
          label="Conversion grade"
          value={result.letterGrade}
          hint={`${result.score} / 100 readiness`}
          tone={result.score >= 80 ? "success" : result.score >= 65 ? "warning" : "danger"}
        />
        <ToolStatTile
          label="Modeled completion"
          value={`${result.estCompletionPct}%`}
          hint="Of visitors who start"
          tone="accent"
        />
        <ToolStatTile
          label="Question count"
          value={String(result.questionCount)}
          hint={result.questionCount <= 8 ? "Low fatigue band" : "Consider branching"}
        />
        <ToolStatTile
          label="Layout impact"
          value={presentationMode === "classic" ? "Classic" : "Progressive"}
          hint={presentationMode === "conversational" ? "+5pt mobile lift" : "Baseline"}
        />
      </ToolStatStrip>

      <div className="grid gap-3 rounded-xl border border-product-border-subtle bg-product-bg-surface p-5">
        <p className="m-0 text-sm font-semibold">Recommended improvements</p>
        <ul className="m-0 grid list-disc gap-2 pl-5 text-sm text-product-text-secondary">
          {result.recommendations.map((rec) => (
            <li key={rec}>{rec}</li>
          ))}
        </ul>
      </div>

      <ToolHandoffCta
        toolSlug="form-conversion-grader"
        label="Build this optimized form in Waitlyze"
        sublabel="Create your conversational or multi-step form with built-in branching logic and completion tracking."
        buildBlueprint={() => ({
          templateId: "form-lead-qualification",
          showReferrals: false,
          summaryBullets: [
            `Conversion score: ${result.score}/100 (Grade ${result.letterGrade})`,
            `Modeled layout: ${result.presentationMode} · ${result.questionCount} questions`,
          ],
        })}
      />
    </ToolWorkspace>
  );
}

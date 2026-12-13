import { buildToolMetadata, ToolPageShell } from "@/components/tools/tool-page-shell";
import { NpsCalculatorWidget } from "@/components/tools/widgets/nps-calculator-widget";

export const metadata = buildToolMetadata("nps-calculator");

export default function NpsCalculatorPage() {
  return (
    <ToolPageShell slug="nps-calculator">
      <NpsCalculatorWidget />
    </ToolPageShell>
  );
}

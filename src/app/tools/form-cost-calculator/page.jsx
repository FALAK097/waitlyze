import { buildToolMetadata, ToolPageShell } from "@/components/tools/tool-page-shell";
import { FormCostWidget } from "@/components/tools/widgets/form-cost-widget";

export const metadata = buildToolMetadata("form-cost-calculator");

export default function FormCostCalculatorPage() {
  return (
    <ToolPageShell slug="form-cost-calculator">
      <FormCostWidget />
    </ToolPageShell>
  );
}

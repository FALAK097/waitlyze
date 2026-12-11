import { buildToolMetadata, ToolPageShell } from "@/components/tools/tool-page-shell";
import { FormConversionWidget } from "@/components/tools/widgets/form-conversion-widget";

export const metadata = buildToolMetadata("form-conversion-grader");

export default function FormConversionGraderPage() {
  return (
    <ToolPageShell slug="form-conversion-grader">
      <FormConversionWidget />
    </ToolPageShell>
  );
}

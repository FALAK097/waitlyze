import { notFound } from "next/navigation";

import { UiStressLab } from "@/components/dev/ui-stress-lab";
import { snapshotTemplate } from "@/lib/templates/catalog.mjs";

export const metadata = { title: "UI stress lab", robots: { index: false, follow: false } };

export default function UiStressPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <UiStressLab snapshot={snapshotTemplate("form-beta-application")} />;
}

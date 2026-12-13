import { renderToolOgImage } from "@/lib/og-image";
import { listTools } from "@/lib/tools/registry.mjs";

export const revalidate = false;

export async function GET() {
  return renderToolOgImage({
    title: "Waitlyze Launch Lab",
    eyebrow: `${listTools().length} Free Form & Waitlist Tools`,
    subtitle:
      "Grade forms, compare costs, audit launch pages and turn the results into a private project draft.",
  });
}

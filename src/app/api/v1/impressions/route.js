import { handleImpressionPost } from "@/lib/impressions/record-impression.mjs";

export async function POST(request) {
  return handleImpressionPost(request, { route: "/api/v1/impressions" });
}

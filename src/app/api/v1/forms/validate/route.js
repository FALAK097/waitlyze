import { authenticateV1, v1Json, v1CorsResponse } from "@/lib/api/v1-auth.mjs";
import { importReport } from "@/lib/forms/portable.mjs";
export function OPTIONS() {
  return v1CorsResponse();
}
export async function POST(request) {
  const auth = await authenticateV1(request, "campaigns:read");
  if (auth.response) return auth.response;
  const body = await request.json().catch(() => null);
  return v1Json(importReport(body?.format, body?.source), { budget: auth.budget });
}

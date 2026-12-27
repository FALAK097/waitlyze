import { markdownResponse } from "@/lib/markdown-response.mjs";

export const revalidate = false;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const path = request.headers.get("x-waitlyze-markdown-path") || searchParams.get("path") || "/";
  return markdownResponse(path);
}

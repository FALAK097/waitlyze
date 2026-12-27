import { markdownResponse } from "@/lib/markdown-response.mjs";

export const revalidate = false;

export async function GET(request, { params }) {
  const { path = [] } = await params;
  return markdownResponse(`/${path.join("/")}`);
}

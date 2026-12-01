import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import {
  composioApiErrorResponse,
  getComposio,
  normalizeComposioToolkitSlug,
} from "@/lib/integrations/composio.mjs";

export async function GET(request) {
  const access = await integrationAccess(request);
  if (access.response) return access.response;

  const url = new URL(request.url);
  const toolkitSlug = normalizeComposioToolkitSlug(url.searchParams.get("toolkit"));
  const search = url.searchParams.get("q")?.trim().slice(0, 100);
  if (!toolkitSlug)
    return NextResponse.json({ error: "Choose an integration first." }, { status: 400 });

  try {
    const response = await getComposio().tools.get(access.workspace.id, {
      toolkits: [toolkitSlug.toUpperCase()],
      limit: 50,
      ...(search ? { search } : {}),
    });
    const tools = Array.isArray(response) ? response : [];
    const data = tools
      .map((tool) => {
        const item = tool?.function || tool;
        const slug = item?.name || item?.slug;
        if (typeof slug !== "string" || !slug.startsWith(`${toolkitSlug.toUpperCase()}_`))
          return null;
        return {
          slug,
          name: slug
            .slice(toolkitSlug.length + 1)
            .toLowerCase()
            .replaceAll("_", " "),
          description: typeof item.description === "string" ? item.description.slice(0, 500) : "",
          inputParameters:
            item.parameters && typeof item.parameters === "object" ? item.parameters : {},
        };
      })
      .filter(Boolean);

    return NextResponse.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const result = composioApiErrorResponse(error);
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
}

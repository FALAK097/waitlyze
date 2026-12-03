import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import {
  composioApiErrorResponse,
  getComposio,
  isSafeComposioTool,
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
    const tools = await getComposio().tools.getRawComposioTools({
      toolkits: [toolkitSlug],
      limit: 50,
      ...(search ? { search } : {}),
    });
    const list = Array.isArray(tools) ? tools : [];
    const prefix = `${toolkitSlug.toUpperCase()}_`;
    const data = list
      .filter(
        (tool) =>
          typeof tool?.slug === "string" &&
          tool.slug.startsWith(prefix) &&
          isSafeComposioTool(tool),
      )
      .map((tool) => ({
        slug: tool.slug,
        name: tool.slug.slice(prefix.length).toLowerCase().replaceAll("_", " "),
        description: typeof tool.description === "string" ? tool.description.slice(0, 500) : "",
        inputParameters:
          tool.inputParameters && typeof tool.inputParameters === "object"
            ? tool.inputParameters
            : {},
      }));

    return NextResponse.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const result = composioApiErrorResponse(error);
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
}

import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import {
  FEATURED_COMPOSIO_BY_SLUG,
  FEATURED_COMPOSIO_CATEGORIES,
  FEATURED_COMPOSIO_TOOLKITS,
} from "@/lib/integrations/composio-presets.mjs";
import { composioApiErrorResponse, listComposioToolkits } from "@/lib/integrations/composio.mjs";
import prisma from "@/lib/prisma";

const noStore = { "Cache-Control": "private, no-store" };

function groupConnectionsByToolkit(connections) {
  const connectedByToolkit = new Map();
  for (const connection of connections) {
    if (!connectedByToolkit.has(connection.toolkitSlug)) {
      connectedByToolkit.set(connection.toolkitSlug, []);
    }
    connectedByToolkit.get(connection.toolkitSlug).push(connection);
  }
  return connectedByToolkit;
}

function buildFeaturedItem(preset, connections = []) {
  return {
    slug: preset.slug,
    name: preset.name,
    description: preset.description,
    logo: preset.logo,
    categories: [{ slug: preset.categorySlug, name: preset.categoryName }],
    toolsCount: 0,
    noAuth: false,
    featured: true,
    authSchemes: ["OAUTH2"],
    composioManagedAuthSchemes: ["OAUTH2"],
    connections,
  };
}

export async function GET(request) {
  const access = await integrationAccess(request);
  if (access.response) return access.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("q")?.trim().slice(0, 100) || "";
  const category = url.searchParams.get("category")?.trim().slice(0, 80) || "";
  const cursor = url.searchParams.get("cursor")?.slice(0, 500) || "";

  const connections = await prisma.workspaceComposioConnection.findMany({
    where: { workspaceId: access.workspace.id },
    select: {
      id: true,
      toolkitSlug: true,
      connectedAccountId: true,
      accountLabel: true,
      status: true,
    },
    orderBy: [{ toolkitSlug: "asc" }, { createdAt: "desc" }],
  });
  const connectedByToolkit = groupConnectionsByToolkit(connections);

  try {
    const { items, nextCursor, categories } = await listComposioToolkits({
      userId: access.workspace.id,
      search,
      category,
      cursor,
    });

    const mapped = items.map((toolkit) => {
      const featured = FEATURED_COMPOSIO_BY_SLUG.get(toolkit.slug);
      return {
        slug: toolkit.slug,
        name: toolkit.name,
        description: toolkit.meta?.description || featured?.description || "",
        logo: toolkit.meta?.logo || featured?.logo || null,
        categories: (toolkit.meta?.categories || []).map((item) => ({
          slug: item.id,
          name: item.name,
        })),
        toolsCount: toolkit.meta?.tools_count || 0,
        noAuth: Boolean(toolkit.no_auth),
        featured: Boolean(featured),
        authSchemes: toolkit.auth_schemes || [],
        composioManagedAuthSchemes: toolkit.composio_managed_auth_schemes || [],
        connections: connectedByToolkit.get(toolkit.slug) || [],
      };
    });

    let data = mapped;
    if (!search && !category && !cursor) {
      const presentSlugs = new Set(mapped.map((item) => item.slug));
      const missingFeatured = FEATURED_COMPOSIO_TOOLKITS.filter(
        (preset) => !presentSlugs.has(preset.slug),
      ).map((preset) => buildFeaturedItem(preset, connectedByToolkit.get(preset.slug) || []));
      data = [...missingFeatured, ...mapped].sort((left, right) => {
        const leftConnected = left.connections.length > 0 ? 0 : 1;
        const rightConnected = right.connections.length > 0 ? 0 : 1;
        if (leftConnected !== rightConnected) return leftConnected - rightConnected;
        const leftRank = FEATURED_COMPOSIO_BY_SLUG.get(left.slug)?.rank ?? 9999;
        const rightRank = FEATURED_COMPOSIO_BY_SLUG.get(right.slug)?.rank ?? 9999;
        if (leftRank !== rightRank) return leftRank - rightRank;
        return left.name.localeCompare(right.name);
      });
    }

    return NextResponse.json(
      { data, nextCursor, categories, configured: true },
      { headers: noStore },
    );
  } catch (error) {
    if (error?.code === "COMPOSIO_NOT_CONFIGURED") {
      const needle = search.toLowerCase();
      const data = FEATURED_COMPOSIO_TOOLKITS.filter((preset) => {
        if (category && preset.categorySlug !== category) return false;
        if (
          needle &&
          !`${preset.name} ${preset.description} ${preset.categoryName}`
            .toLowerCase()
            .includes(needle)
        ) {
          return false;
        }
        return true;
      }).map((preset) => buildFeaturedItem(preset, connectedByToolkit.get(preset.slug) || []));

      return NextResponse.json(
        {
          data,
          nextCursor: null,
          categories: FEATURED_COMPOSIO_CATEGORIES,
          configured: false,
        },
        { headers: noStore },
      );
    }
    const result = composioApiErrorResponse(error);
    return NextResponse.json({ error: result.error }, { status: result.status, headers: noStore });
  }
}

import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import {
  FEATURED_COMPOSIO_BY_SLUG,
  FEATURED_COMPOSIO_CATEGORIES,
  VISIBLE_COMPOSIO_TOOLKITS,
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

function compactSlug(slug) {
  return String(slug || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function presetForSlug(slug) {
  const compact = compactSlug(slug);
  return FEATURED_COMPOSIO_TOOLKITS.find((preset) => compactSlug(preset.slug) === compact);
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

function buildCustomConnectedItem(toolkitSlug, connections = []) {
  const formattedName = toolkitSlug
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  return {
    slug: toolkitSlug,
    name: formattedName || toolkitSlug,
    description: "Connected app automation.",
    logo: null,
    categories: [],
    toolsCount: 0,
    noAuth: false,
    featured: false,
    authSchemes: ["OAUTH2"],
    composioManagedAuthSchemes: ["OAUTH2"],
    connections,
  };
}

function sortCatalogItems(items) {
  return [...items].sort((left, right) => {
    const leftConnected = left.connections.length > 0 ? 0 : 1;
    const rightConnected = right.connections.length > 0 ? 0 : 1;
    if (leftConnected !== rightConnected) return leftConnected - rightConnected;
    const leftRank = FEATURED_COMPOSIO_BY_SLUG.get(left.slug)?.rank ?? 9999;
    const rightRank = FEATURED_COMPOSIO_BY_SLUG.get(right.slug)?.rank ?? 9999;
    if (leftRank !== rightRank) return leftRank - rightRank;
    return left.name.localeCompare(right.name);
  });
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
      const featured = presetForSlug(toolkit.slug);
      const providerLogoFirst = ["jira", "linear"].includes(compactSlug(toolkit.slug));
      return {
        slug: toolkit.slug,
        name: toolkit.name,
        description: toolkit.meta?.description || featured?.description || "",
        logo: providerLogoFirst
          ? toolkit.meta?.logo || featured?.logo || null
          : featured?.logo || toolkit.meta?.logo || null,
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

    const visibleSlugs = new Set(VISIBLE_COMPOSIO_TOOLKITS.map((item) => compactSlug(item.slug)));
    let data = mapped.filter(
      (item) => visibleSlugs.has(compactSlug(item.slug)) || item.connections.length > 0,
    );
    if (!search && !category && !cursor) {
      const presentSlugs = new Set(data.map((item) => compactSlug(item.slug)));
      const missingFeatured = VISIBLE_COMPOSIO_TOOLKITS.filter(
        (preset) => !presentSlugs.has(compactSlug(preset.slug)),
      ).map((preset) => buildFeaturedItem(preset, connectedByToolkit.get(preset.slug) || []));
      const missingConnected = Array.from(connectedByToolkit.entries())
        .filter(([slug]) => !presentSlugs.has(slug) && !FEATURED_COMPOSIO_BY_SLUG.has(slug))
        .map(([slug, list]) => buildCustomConnectedItem(slug, list));
      data = sortCatalogItems([...missingConnected, ...missingFeatured, ...data]);
    }

    return NextResponse.json(
      { data, nextCursor, categories, configured: true },
      { headers: noStore },
    );
  } catch (error) {
    if (error?.code === "COMPOSIO_NOT_CONFIGURED") {
      const needle = search.toLowerCase();
      const featuredItems = VISIBLE_COMPOSIO_TOOLKITS.filter((preset) => {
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

      const customConnected = Array.from(connectedByToolkit.entries())
        .filter(([slug]) => !FEATURED_COMPOSIO_BY_SLUG.has(slug))
        .map(([slug, list]) => buildCustomConnectedItem(slug, list))
        .filter((item) => {
          if (category) return false;
          if (needle && !`${item.slug} ${item.name}`.toLowerCase().includes(needle)) {
            return false;
          }
          return true;
        });

      return NextResponse.json(
        {
          data: sortCatalogItems([...customConnected, ...featuredItems]),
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

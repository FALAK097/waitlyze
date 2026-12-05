import { NextResponse } from "next/server";

import { integrationAccess } from "@/lib/integrations/access";
import {
  FEATURED_COMPOSIO_BY_SLUG,
  FEATURED_COMPOSIO_CATEGORIES,
  VISIBLE_COMPOSIO_TOOLKITS,
} from "@/lib/integrations/composio-presets.mjs";
import {
  composioApiErrorResponse,
  getComposio,
  listComposioToolkits,
} from "@/lib/integrations/composio.mjs";
import { integrationLogo } from "@/lib/integrations/logos.mjs";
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
  return VISIBLE_COMPOSIO_TOOLKITS.find((preset) => compactSlug(preset.slug) === compact);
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
    authSchemes: [],
    composioManagedAuthSchemes: [],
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
  const needle = search.toLowerCase();
  const presets = VISIBLE_COMPOSIO_TOOLKITS.filter(
    (preset) =>
      (!category || preset.categorySlug === category) &&
      (!needle ||
        `${preset.name} ${preset.slug} ${preset.description} ${preset.categoryName}`
          .toLowerCase()
          .includes(needle)),
  );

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
    getComposio();
    const items = presets.length
      ? await listComposioToolkits(presets.map((preset) => preset.slug))
      : [];

    const mapped = items.map((toolkit) => {
      const featured = presetForSlug(toolkit.slug);
      return {
        slug: toolkit.slug,
        name: featured?.name || toolkit.name,
        description: featured?.description || toolkit.meta?.description || "",
        logo: integrationLogo(toolkit.slug, toolkit.meta?.logo),
        categories: (toolkit.meta?.categories || []).map((item) => ({
          slug: item.slug,
          name: item.name,
        })),
        toolsCount: toolkit.meta?.toolsCount || 0,
        noAuth: Boolean(toolkit.noAuth),
        featured: Boolean(featured),
        authSchemes: toolkit.authSchemes || [],
        composioManagedAuthSchemes: toolkit.composioManagedAuthSchemes || [],
        connections: connectedByToolkit.get(toolkit.slug) || [],
      };
    });

    return NextResponse.json(
      {
        data: sortCatalogItems(mapped),
        nextCursor: null,
        categories: FEATURED_COMPOSIO_CATEGORIES,
        configured: true,
      },
      { headers: noStore },
    );
  } catch (error) {
    if (error?.code === "COMPOSIO_NOT_CONFIGURED") {
      const featuredItems = presets.map((preset) =>
        buildFeaturedItem(preset, connectedByToolkit.get(preset.slug) || []),
      );

      return NextResponse.json(
        {
          data: sortCatalogItems(featuredItems),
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

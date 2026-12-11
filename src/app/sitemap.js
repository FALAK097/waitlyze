import { getPostModifiedDate, getPosts, getTags, MIN_INDEXABLE_TAG_POSTS } from "@/lib/blog-source";
import { competitors } from "@/lib/comparison-data";
import { FEATURES_LIST } from "@/lib/features-data";
import { GLOSSARY_TERMS } from "@/lib/glossary-data";
import { SITE_URL } from "@/lib/site-metadata";
import { source } from "@/lib/source";
import { TEMPLATE_IDS } from "@/lib/templates/gallery.mjs";
import { listTools, TOOLS_UPDATED_DATE } from "@/lib/tools/registry.mjs";
import { USE_CASES } from "@/lib/use-cases-data";

// Editorial update dates, not the time a crawler requests this file. Bump
// SITE_UPDATED when shared marketing, template or docs content changes. Bump
// HOME_UPDATED for homepage edits and MCP_DOCS_UPDATED for /docs/api/mcp edits.
const SITE_UPDATED = "2026-12-11";
const HOME_UPDATED = "2026-12-11";
const MCP_DOCS_UPDATED = "2026-12-09";
const SITE_MAP_UPDATED = "2026-11-30";
const PRIVACY_UPDATED = "2026-11-18";
const LEGAL_UPDATED = "2026-11-18";

export const revalidate = 3600;

export default function sitemap() {
  const posts = getPosts();
  const newestPost =
    posts.reduce((latest, post) => {
      const modified = getPostModifiedDate(post.data);
      return !latest || modified > latest ? modified : latest;
    }, undefined) ?? SITE_UPDATED;
  return [
    { url: SITE_URL, lastModified: HOME_UPDATED, priority: 1 },
    { url: `${SITE_URL}/tools`, lastModified: TOOLS_UPDATED_DATE, priority: 0.9 },
    ...listTools().map((tool) => ({
      url: `${SITE_URL}${tool.path}`,
      lastModified: tool.methodology?.updatedAt || TOOLS_UPDATED_DATE,
      priority: tool.priority === "P0" ? 0.8 : 0.7,
    })),
    { url: `${SITE_URL}/form-builder`, lastModified: SITE_UPDATED, priority: 0.9 },
    { url: `${SITE_URL}/waitlist-software`, lastModified: SITE_UPDATED, priority: 0.9 },
    { url: `${SITE_URL}/demo`, lastModified: SITE_UPDATED, priority: 0.85 },
    { url: `${SITE_URL}/features`, lastModified: SITE_UPDATED, priority: 0.9 },
    ...FEATURES_LIST.map((f) => ({
      url: `${SITE_URL}/features/${f.slug}`,
      lastModified: SITE_UPDATED,
      priority: 0.75,
    })),
    { url: `${SITE_URL}/pricing`, lastModified: SITE_UPDATED, priority: 0.9 },
    { url: `${SITE_URL}/about`, lastModified: SITE_UPDATED, priority: 0.7 },
    { url: `${SITE_URL}/templates`, lastModified: SITE_UPDATED, priority: 0.8 },
    { url: `${SITE_URL}/alternatives`, lastModified: SITE_UPDATED, priority: 0.8 },
    { url: `${SITE_URL}/compare`, lastModified: SITE_UPDATED, priority: 0.8 },
    { url: `${SITE_URL}/compare/forms`, lastModified: SITE_UPDATED, priority: 0.85 },
    { url: `${SITE_URL}/use-cases`, lastModified: SITE_UPDATED, priority: 0.8 },
    ...USE_CASES.map((u) => ({
      url: `${SITE_URL}/use-cases/${u.slug}`,
      lastModified: SITE_UPDATED,
      priority: 0.75,
    })),
    { url: `${SITE_URL}/glossary`, lastModified: SITE_UPDATED, priority: 0.7 },
    ...GLOSSARY_TERMS.map((g) => ({
      url: `${SITE_URL}/glossary/${g.slug}`,
      lastModified: SITE_UPDATED,
      priority: 0.65,
    })),
    { url: `${SITE_URL}/site-map`, lastModified: SITE_MAP_UPDATED, priority: 0.5 },
    ...competitors.map(({ slug }) => ({
      url: `${SITE_URL}/alternatives/${slug}`,
      lastModified: "2026-11-09",
      priority: 0.7,
    })),
    ...TEMPLATE_IDS.map((id) => ({
      url: `${SITE_URL}/templates/${id}`,
      lastModified: SITE_UPDATED,
      priority: 0.7,
    })),
    { url: `${SITE_URL}/blog`, lastModified: newestPost, priority: 0.8 },
    ...posts.map((post) => ({
      url: `${SITE_URL}${post.url}`,
      lastModified: getPostModifiedDate(post.data),
      priority: 0.7,
    })),
    ...getTags()
      .filter((tag) => tag.count >= MIN_INDEXABLE_TAG_POSTS)
      .map((tag) => ({
        url: `${SITE_URL}/blog/tag/${tag.slug}`,
        lastModified:
          posts.reduce((latest, post) => {
            if (!post.data.tags.includes(tag.name)) return latest;
            const modified = getPostModifiedDate(post.data);
            return !latest || modified > latest ? modified : latest;
          }, undefined) ?? SITE_UPDATED,
        priority: 0.4,
      })),
    ...source.getPages().map((page) => ({
      url: `${SITE_URL}${page.url}`,
      lastModified: page.url === "/docs/api/mcp" ? MCP_DOCS_UPDATED : SITE_UPDATED,
      priority: page.slugs.length === 0 ? 0.6 : 0.5,
    })),
    { url: `${SITE_URL}/docs/changelog`, lastModified: SITE_UPDATED, priority: 0.4 },
    { url: `${SITE_URL}/security`, lastModified: SITE_UPDATED, priority: 0.5 },
    { url: `${SITE_URL}/dpa`, lastModified: SITE_UPDATED, priority: 0.4 },
    { url: `${SITE_URL}/subprocessors`, lastModified: SITE_UPDATED, priority: 0.4 },
    { url: `${SITE_URL}/privacy`, lastModified: PRIVACY_UPDATED, priority: 0.3 },
    { url: `${SITE_URL}/terms`, lastModified: LEGAL_UPDATED, priority: 0.3 },
    { url: `${SITE_URL}/support`, lastModified: LEGAL_UPDATED, priority: 0.3 },
    { url: `${SITE_URL}/refund-policy`, lastModified: LEGAL_UPDATED, priority: 0.3 },
  ];
}

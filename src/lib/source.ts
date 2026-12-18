import { loader, llms } from "fumadocs-core/source";
import { createElement } from "react";

import { docs } from "../../.source/server";
import { docsRoute } from "./docs-shared";
import { integrationLogo } from "./integrations/logos.mjs";

export const source = loader({
  baseUrl: docsRoute,
  source: docs.toFumadocsSource(),
  icon: (icon) => {
    const src = icon ? integrationLogo(icon) : undefined;
    if (src) {
      return createElement("img", {
        src,
        alt: "",
        width: 16,
        height: 16,
        style: { width: 16, height: 16, objectFit: "contain", flexShrink: 0 },
      });
    }
  },
});

export function docsMarkdown(text: string) {
  return text.replaceAll(
    "<ApiExplorer />",
    "```sh\ncurl -fsS https://waitlyze.com/openapi.json\n```",
  );
}

export const docsLlms = llms(source, {
  renderPage: async (page) => `# ${page.data.title} (${page.url})

${docsMarkdown(await page.data.getText("processed"))}`,
});

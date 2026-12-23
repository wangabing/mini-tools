import type { MetadataRoute } from "next";
import { BETOOL_TOOL_SLUGS } from "@/src/data/betool";
import { getSiteUrl } from "@/src/config/site";
import { LEARNING_TOOLS } from "@/src/data/learning-tools";
import { TANG_POEMS } from "@/src/data/tang-poetry";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  return [
    { url: `${siteUrl}/`, changeFrequency: "weekly", priority: 1 },
    ...BETOOL_TOOL_SLUGS.map((tool) => ({ url: `${siteUrl}/${tool}/` })),
    { url: `${siteUrl}/learn/` },
    ...LEARNING_TOOLS.map(({ href }) => ({ url: siteUrl + href })),
    ...TANG_POEMS.map(({ slug }) => ({ url: `${siteUrl}/learn/poetry/${slug}/` })),
    { url: `${siteUrl}/donate/` },
    { url: `${siteUrl}/privacy/` },
  ];
}

import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { getPublicTemplates } from "@/lib/templates/public-templates";
import { occasionsList } from "@/data/templates";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/templates`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/pricing`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_URL}/music`, lastModified: now, changeFrequency: "weekly", priority: 0.75 },
    { url: `${SITE_URL}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/refund-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const templates = await getPublicTemplates();
  const templateRoutes: MetadataRoute.Sitemap = templates
    .filter((t) => Boolean(t.slug))
    .map((tpl) => ({
      url: `${SITE_URL}/templates/${encodeURIComponent(tpl.slug)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    }));

  const occasionSlugSet = new Set<string>(
    occasionsList.map((o) => o.name.toLowerCase().replace(/['\s]+/g, "-"))
  );
  try {
    const categories = await store.listCategories();
    for (const cat of categories) {
      if (cat.isActive && cat.slug) occasionSlugSet.add(cat.slug.toLowerCase());
    }
  } catch {
    // fallback to static occasions
  }

  const occasionRoutes: MetadataRoute.Sitemap = Array.from(occasionSlugSet).map((slug) => ({
    url: `${SITE_URL}/occasions/${encodeURIComponent(slug)}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [...staticRoutes, ...templateRoutes, ...occasionRoutes];
}

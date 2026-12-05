import type { Metadata } from "next";
import OccasionCatalogClient from "@/components/pages/OccasionCatalogClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { occasionsList } from "@/data/templates";
import { buildPageMetadata, resolveCanonicalUrl, SITE_URL } from "@/lib/seo";

export const revalidate = 300;

interface Props {
  params: Promise<{ slug: string }>;
}

function resolveOccasionInfo(slug: string) {
  const matched = occasionsList.find(
    (o) => o.name.toLowerCase().replace(/['\s]+/g, "-") === slug.toLowerCase()
  );
  if (matched) return matched;
  const fallbackName = slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, " ");
  return {
    name: fallbackName,
    description: `Bespoke digital ${fallbackName.toLowerCase()} invitation web pages and interactive event portals at You Are Mine.`,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const info = resolveOccasionInfo(slug);
  return buildPageMetadata({
    title: `${info.name} Digital Invitation Websites & Templates | You Are Mine`,
    description:
      info.description ||
      `Explore interactive ${info.name.toLowerCase()} digital invitations with music, RSVP & instant WhatsApp sharing.`,
    path: `/occasions/${slug}`,
    keywords: [
      `${info.name} digital invitation`,
      `${info.name} wedding card website`,
      "online invitation India",
      "You Are Mine",
    ],
  });
}

export default async function OccasionPage({ params }: Props) {
  const { slug } = await params;
  const info = resolveOccasionInfo(slug);

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${info.name} Digital Invitations`,
    description: info.description,
    url: resolveCanonicalUrl(`/occasions/${slug}`),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Templates", item: `${SITE_URL}/templates` },
      {
        "@type": "ListItem",
        position: 3,
        name: info.name,
        item: resolveCanonicalUrl(`/occasions/${slug}`),
      },
    ],
  };

  return (
    <>
      <JsonLd data={[collectionSchema, breadcrumbSchema]} />
      <OccasionCatalogClient />
    </>
  );
}

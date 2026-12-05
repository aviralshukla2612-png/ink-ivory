import type { Metadata } from "next";
import TemplateDetailsClient from "@/components/pages/TemplateDetailsClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { getPublicTemplateById } from "@/lib/templates/public-templates";
import { buildPageMetadata, resolveCanonicalUrl, resolveOgImageUrl, SITE_URL } from "@/lib/seo";

export const revalidate = 300;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tpl = await getPublicTemplateById(slug);
  if (!tpl) {
    return buildPageMetadata({
      title: "Invitation Template | You Are Mine",
      description: "Explore bespoke interactive digital invitation web pages at You Are Mine.",
      path: `/templates/${slug}`,
    });
  }

  return buildPageMetadata({
    title: `${tpl.title} — ${tpl.occasion} Digital Invitation | You Are Mine`,
    description:
      tpl.description ||
      `Customize ${tpl.title} with names, couple photos, background music, and live RSVP. Instant launch at ₹${tpl.price ?? 299}.`,
    path: `/templates/${tpl.slug}`,
    image: tpl.previewImage,
    keywords: [tpl.title, tpl.occasion, ...(tpl.tags || []), "digital invitation website"],
  });
}

export default async function TemplateDetailsPage({ params }: Props) {
  const { slug } = await params;
  const tpl = await getPublicTemplateById(slug);

  const productSchema = tpl
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: tpl.title,
        description: tpl.description,
        sku: tpl.id,
        image: [resolveOgImageUrl(tpl.previewImage)],
        brand: {
          "@type": "Brand",
          name: "You Are Mine",
        },
        category: `Digital Invitations > ${tpl.occasion}`,
        offers: {
          "@type": "Offer",
          url: resolveCanonicalUrl(`/templates/${tpl.slug}`),
          priceCurrency: "INR",
          price: Number(tpl.price ?? 299).toFixed(2),
          availability: "https://schema.org/InStock",
          itemCondition: "https://schema.org/NewCondition",
        },
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: String(tpl.rating || 4.9),
          reviewCount: String(Math.max(1, tpl.reviewsCount || 1)),
        },
      }
    : null;

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Templates", item: `${SITE_URL}/templates` },
      ...(tpl
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: tpl.title,
              item: resolveCanonicalUrl(`/templates/${tpl.slug}`),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <JsonLd data={productSchema ? [productSchema, breadcrumbSchema] : [breadcrumbSchema]} />
      <TemplateDetailsClient />
    </>
  );
}

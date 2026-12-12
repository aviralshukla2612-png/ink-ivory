import type { Metadata } from "next";
import { getPublicTemplateById } from "@/lib/templates/public-templates";
import { buildPageMetadata } from "@/lib/seo";

interface Props {
  params: Promise<{ templateId: string }>;
  children: React.ReactNode;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { templateId } = await params;
  const tpl = await getPublicTemplateById(templateId);

  if (!tpl) {
    return buildPageMetadata({
      title: "Customize Invitation | You Are Mine",
      description: "Personalize your digital invitation with names, photos, music, and event details.",
      path: `/customize/${templateId}`,
    });
  }

  return buildPageMetadata({
    title: tpl.seoTitle || `${tpl.title} — ${tpl.occasion} Digital Invitation | You Are Mine`,
    description:
      tpl.seoDescription ||
      tpl.description ||
      `Customize ${tpl.title} with names, couple photos, background music, and live RSVP.`,
    path: `/customize/${templateId}`,
    image: tpl.previewImage,
  });
}

export default function CustomizeTemplateLayout({ children }: Props) {
  return children;
}
